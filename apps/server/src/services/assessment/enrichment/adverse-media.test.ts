import { describe, it, expect, vi, beforeEach } from 'vitest';
import type {
	AdverseMedia,
	ResolvedCompany,
	WebSearchResult,
} from '@tunic/models';

vi.mock('../../../llm/client.js', () => ({
	callLLM: vi.fn(),
	MODEL: 'google/gemini-flash-2.0',
}));
vi.mock('../assessment-log.js', () => ({ logLLMCall: vi.fn() }));

import { structureAdverseMedia } from './adverse-media.js';
import { callLLM } from '../../../llm/client.js';

const mockCompany: ResolvedCompany = {
	company_name: 'Acme Ltd',
	registration_number: '12345678',
	jurisdiction: 'england-wales',
};

const mockResults: WebSearchResult[] = [
	{
		url: 'https://example.com/news/acme',
		title: 'Acme Ltd announces expansion',
		snippet: 'Acme Ltd is opening a new office in London.',
	},
];

const validAdverseMedia: AdverseMedia = {
	mentions: [],
	overall_sentiment: 'neutral',
	has_adverse_signals: false,
};

const callLLMMock = vi.mocked(callLLM);

beforeEach(() => {
	callLLMMock.mockReset();
});

describe('structureAdverseMedia', () => {
	it('resolves with valid adverse media on first attempt', async () => {
		callLLMMock.mockResolvedValueOnce({
			data: validAdverseMedia,
			completionTokens: 90,
		});

		const result = await structureAdverseMedia(
			mockResults,
			mockCompany,
			'qid-1',
		);

		expect(result).toEqual(validAdverseMedia);
		expect(callLLMMock).toHaveBeenCalledTimes(1);
	});

	it('retries once on invalid response and resolves on second attempt', async () => {
		// First call: missing required fields
		callLLMMock.mockResolvedValueOnce({
			data: { mentions: [] },
			completionTokens: 75,
		});
		// Second call: valid adverse media
		callLLMMock.mockResolvedValueOnce({
			data: validAdverseMedia,
			completionTokens: 105,
		});

		const result = await structureAdverseMedia(
			mockResults,
			mockCompany,
			'qid-2',
		);

		expect(result).toEqual(validAdverseMedia);
		expect(callLLMMock).toHaveBeenCalledTimes(2);
	});

	it('throws after two failed attempts and never returns a malformed object', async () => {
		callLLMMock.mockResolvedValue({
			data: { mentions: [] },
			completionTokens: 60,
		});

		await expect(
			structureAdverseMedia(mockResults, mockCompany, 'qid-3'),
		).rejects.toThrow('LLM adverse media structuring failed after retry');

		expect(callLLMMock).toHaveBeenCalledTimes(2);
	});
});
