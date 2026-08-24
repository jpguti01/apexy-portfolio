export interface ExerciseUrlCandidate {
  url: string;
  provider: 'appbefit' | 'smartworkout' | 'generic';
  name: string;
  alternateName: string | null;
  bodyPart: string | null;
  hint: string | null;
  warnings: string[];
}

const SUPPORTED_HOSTS = new Set([
  'appbefit.com',
  'www.appbefit.com',
  'smartworkout.app',
  'www.smartworkout.app',
]);

const BODY_PART_LABELS: Record<string, string> = {
  CHEST: 'peito',
  BACK: 'costas',
  SHOULDERS: 'ombro',
  BICEPS: 'biceps',
  TRICEPS: 'triceps',
  ABS: 'abdomen',
  ABDOMINALS: 'abdomen',
  GLUTES: 'gluteo',
  QUADRICEPS: 'quadriceps',
  HAMSTRINGS: 'posterior',
  CALVES: 'panturrilha',
  FOREARMS: 'antebraco',
  TRAPEZIUS: 'trapezio',
};

export function assertSupportedExerciseUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('invalid_url');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('unsupported_protocol');
  }
  if (!SUPPORTED_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error('unsupported_host');
  }
  return parsed;
}

export function extractExerciseCandidate(rawUrl: string, html: string): ExerciseUrlCandidate {
  const url = assertSupportedExerciseUrl(rawUrl);
  const host = url.hostname.toLowerCase();
  const provider = host.includes('smartworkout') ? 'smartworkout' : host.includes('appbefit') ? 'appbefit' : 'generic';
  const text = normalizeWhitespace(stripTags(html));
  const h1 = normalizeExerciseName(getTagText(html, 'h1'));
  const h2 = normalizeExerciseName(getTagText(html, 'h2'));
  const title = normalizeExerciseName(getTagText(html, 'title'));
  const name = h1 || titleFromPath(url) || title;
  if (!name) throw new Error('exercise_name_not_found');

  const bodyPart = extractBodyPart(provider, text);
  const alternateName = h2 && h2.toLowerCase() !== name.toLowerCase() ? h2 : null;
  const hints = [
    bodyPart ? `grupo muscular provável: ${bodyPart}` : null,
    alternateName ? `nome alternativo: ${alternateName}` : null,
    `fonte analisada: ${provider}`,
  ].filter(Boolean);

  return {
    url: url.toString(),
    provider,
    name,
    alternateName,
    bodyPart,
    hint: hints.length > 0 ? hints.join('; ') : null,
    warnings: [
      'Mídias de terceiros não são copiadas automaticamente; use apenas assets próprios, licenciados ou enviados por você.',
    ],
  };
}

function getTagText(html: string, tag: string): string {
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = html.match(re);
  return match ? decodeHtmlEntities(stripTags(match[1])) : '';
}

function stripTags(input: string): string {
  return input
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
}

function normalizeWhitespace(input: string): string {
  return decodeHtmlEntities(input).replace(/\s+/g, ' ').trim();
}

function normalizeExerciseName(input: string): string {
  const cleaned = normalizeWhitespace(input)
    .replace(/\s+[–|-]\s+(Befit|SmartWorkout).*$/i, '')
    .replace(/^exercise_detail\./i, '')
    .trim();
  return cleaned.length > 120 ? cleaned.slice(0, 120).trim() : cleaned;
}

function titleFromPath(url: URL): string | null {
  const last = url.pathname.split('/').filter(Boolean).pop();
  if (!last) return null;
  return decodeURIComponent(last)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
}

function extractBodyPart(provider: ExerciseUrlCandidate['provider'], text: string): string | null {
  if (provider === 'smartworkout') {
    const match = text.match(/exercise_detail\.body_part:\s*enums\.body_part\.([A-Z_]+)/i);
    if (match) return BODY_PART_LABELS[match[1].toUpperCase()] ?? match[1].toLowerCase();
  }
  if (provider === 'appbefit') {
    const groups = [
      ['Chest', 'peito'],
      ['Back', 'costas'],
      ['Shoulders', 'ombro'],
      ['Triceps', 'triceps'],
      ['Biceps', 'biceps'],
      ['Quadriceps', 'quadriceps'],
      ['Hamstrings', 'posterior'],
      ['Glutes', 'gluteo'],
      ['Calves', 'panturrilha'],
      ['Abdominals', 'abdomen'],
    ] as const;
    for (const [needle, label] of groups) {
      if (new RegExp(`\\b${needle}\\b`, 'i').test(text)) return label;
    }
  }
  return null;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}
