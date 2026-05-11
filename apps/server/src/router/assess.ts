import { Hono } from 'hono';
import { streamSSE, type SSEStreamingApi } from 'hono/streaming';
import {
	CompanyAssessRequestSchema,
	CompanyRiskAssessmentSchema,
	type CompanyAssessRequest,
	type CompanyRiskAssessment,
	type JurisdictionStrategy,
	type ResolvedCompany,
	type SourceCompleteEvent,
} from '@tunic/models';
import { getStrategy } from '../services/search/registry.js';
import { runAssessment } from '../services/assessment/run-assessment.js';
import {
	getCachedAssessment,
	getCachedCompany,
	makeCacheKey,
	setCachedAssessment,
	setCachedCompany,
} from '../store/store.js';
import { logger } from '../utils/logger.js';

const ASSESSMENT_TIMEOUT_MS = 30_000;

// OpenAPIHono actually does not support streaming events...
export const assessRouter = new Hono().post('/', async (c) => {
	const body = await c.req.json();
	const parsed = CompanyAssessRequestSchema.safeParse(body);
	if (!parsed.success) {
		logger.warn('assess: invalid request body', {
			errors: String(parsed.error),
		});
		return c.json({ error: 'Invalid request' }, 400);
	}

	const strategy = getStrategy(parsed.data.jurisdiction);
	if (!strategy) {
		logger.warn('assess: unsupported jurisdiction', {
			jurisdiction: parsed.data.jurisdiction,
		});
		return c.json(
			{ error: `Unsupported jurisdiction: ${parsed.data.jurisdiction}` },
			400,
		);
	}

	logger.info('assess: resolving company', {
		jurisdiction: parsed.data.jurisdiction,
		registration_number: parsed.data.registration_number,
	});
	const { company, cacheKey } = await resolveCompany(parsed.data, strategy);
	if (!company) {
		logger.warn('assess: company not found', {
			registration_number: parsed.data.registration_number,
		});
		return c.json(
			{ error: `Company not found: ${parsed.data.registration_number}` },
			404,
		);
	}
	if (!getCachedCompany(cacheKey)) {
		setCachedCompany(cacheKey, company);
		logger.debug('assess: company cached', { cacheKey });
	} else {
		logger.debug('assess: company cache hit', { cacheKey });
	}

	logger.info('assess: starting SSE stream', {
		cacheKey,
		company: company.company_name,
	});
	return streamSSE(c, (stream) =>
		streamAssessment(
			stream,
			company,
			strategy,
			cacheKey,
			ASSESSMENT_TIMEOUT_MS,
		),
	);
});

async function streamAssessment(
	stream: SSEStreamingApi,
	company: ResolvedCompany,
	strategy: JurisdictionStrategy,
	cacheKey: string,
	timeoutMs: number,
) {
	const queryId = crypto.randomUUID();
	const cached = getCachedAssessment(cacheKey);

	let result: CompanyRiskAssessment;
	if (cached) {
		logger.info('assess: assessment cache hit', { queryId, cacheKey });
		result = cached;
	} else {
		logger.info('assess: running assessment', { queryId, cacheKey, timeoutMs });
		const abortController = new AbortController();
		const timer = setTimeout(() => abortController.abort(), timeoutMs);

		try {
			result = await performCompanyAssessment({
				company,
				strategy,
				queryId,
				stream,
				abortController,
			});
		} catch (err) {
			const isTimeout = err instanceof Error && err.message === 'timeout';
			if (isTimeout) {
				logger.warn('assess: assessment timed out', {
					queryId,
					cacheKey,
					timeoutMs,
				});
			} else {
				logger.error('assess: assessment failed', {
					queryId,
					cacheKey,
					err: String(err),
				});
			}
			await stream.writeSSE({
				data: JSON.stringify({
					type: 'error',
					message: isTimeout
						? 'Assessment timed out. Please try again.'
						: 'Assessment failed. Please try again.',
				}),
			});
			return;
		} finally {
			clearTimeout(timer);
		}

		setCachedAssessment(cacheKey, result);
		logger.info('assess: assessment cached', { queryId, cacheKey });
	}

	const validated = CompanyRiskAssessmentSchema.safeParse(result);
	if (!validated.success) {
		logger.error('assess: result validation failed', {
			queryId,
			errors: String(validated.error),
		});
		await stream.writeSSE({
			data: JSON.stringify({
				type: 'error',
				message: 'Assessment validation failed',
			}),
		});
		return;
	}

	logger.info('assess: sending result', { queryId });
	await stream.writeSSE({
		data: JSON.stringify({ type: 'result', data: validated.data }),
	});
	await stream.writeSSE({ data: JSON.stringify({ type: 'done' }) });
}

type AssessCompanyCommand = {
	company: ResolvedCompany;
	strategy: JurisdictionStrategy;
	queryId: string;
	stream: SSEStreamingApi;
	abortController: AbortController;
};

async function performCompanyAssessment({
	company,
	strategy,
	queryId,
	stream,
	abortController,
}: AssessCompanyCommand): Promise<CompanyRiskAssessment> {
	return await Promise.race([
		runAssessment(
			company,
			strategy.sources,
			queryId,
			(event: SourceCompleteEvent) => {
				logger.debug('assess: source complete', {
					queryId,
					source: event.source,
					status: event.status,
				});
				return stream.writeSSE({ data: JSON.stringify(event) });
			},
		),
		new Promise<never>((_, reject) =>
			abortController.signal.addEventListener('abort', () =>
				reject(new Error('timeout')),
			),
		),
	]);
}

async function resolveCompany(
	body: CompanyAssessRequest,
	strategy: JurisdictionStrategy,
) {
	const cacheKey = makeCacheKey(body.jurisdiction, body.registration_number);
	const company =
		getCachedCompany(cacheKey) ??
		(await strategy.resolveByRegistrationNumber(body.registration_number));
	return { company, cacheKey };
}
