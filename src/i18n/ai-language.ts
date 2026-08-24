import { DEFAULT_LOCALE, isValidLocale, type Locale } from './config';

const AI_LANGUAGE_NAMES: Record<Locale, string> = {
  'pt-BR': 'Brazilian Portuguese',
  en: 'English',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  'zh-CN': 'Simplified Chinese',
};

export function normalizeLocale(value: unknown): Locale {
  return isValidLocale(value) ? value : DEFAULT_LOCALE;
}

export function aiResponseLanguage(locale: unknown): string {
  return AI_LANGUAGE_NAMES[normalizeLocale(locale)];
}

export function aiResponseLanguageInstruction(locale: unknown): string {
  const language = aiResponseLanguage(locale);
  return `\n\n## Response language\nRespond entirely in ${language}. Translate headings, explanations, action summaries, suggested messages and table labels into ${language}. Keep product names, validated tool names, scientific citations and raw database field names unchanged when necessary. If the user writes in another language, their saved platform preference still defines the default response language unless they explicitly ask for a different language in that message.`;
}
