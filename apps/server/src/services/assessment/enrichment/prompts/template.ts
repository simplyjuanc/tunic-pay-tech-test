import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEMPLATES_DIR = join(
	dirname(fileURLToPath(import.meta.url)),
	'templates',
);

export function loadTemplate(filename: string): string {
	return readFileSync(join(TEMPLATES_DIR, filename), 'utf-8');
}

export function injectParams(
	template: string,
	params: Record<string, string>,
): string {
	return template.replace(/\{\{(\w+)\}\}/g, (_, key) => params[key] ?? '');
}

export function buildPrompt(
	template: string,
	correctionFeedback?: string,
): string {
	return `${template}${correctionFeedback ? `\nYour previous response was invalid. Errors:\n${correctionFeedback}\nFix these issues.` : ''}`;
}
