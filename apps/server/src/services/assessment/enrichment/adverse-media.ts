import {
	AdverseMediaSchema,
	type AdverseMedia,
	type ResolvedCompany,
	type WebSearchResult,
} from '@tunic/models';
import { buildAdverseMediaPrompt } from './prompts/adverse-media.prompt.js';
import { structureWithRetry } from '../../../llm/pipeline.js';

export async function structureAdverseMedia(
	results: WebSearchResult[],
	company: ResolvedCompany,
	queryId = 'unknown',
): Promise<AdverseMedia> {
	return structureWithRetry({
		promptBuilder: buildAdverseMediaPrompt,
		parser: AdverseMediaSchema.safeParse,
		initialPromptParams: { company, results },
		retryPromptParams: (feedback) => ({
			company,
			results,
			correctionFeedback: feedback,
		}),
		queryId,
		errorMessage: 'LLM adverse media structuring failed after retry',
	});
}
