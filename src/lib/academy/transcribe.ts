// Whisper transcribe wrapper — usa OpenAI Whisper-1 (mesmo provider do Voice Mode)
// Aceita ArrayBuffer de áudio/vídeo (OpenAI extrai audio automaticamente de mp4/webm).

const WHISPER_ENDPOINT = 'https://api.openai.com/v1/audio/transcriptions';

export type TranscribeSegment = {
  id: number;
  start: number;
  end: number;
  text: string;
};

export type TranscribeResult = {
  text: string;
  language: string;
  segments: TranscribeSegment[];
  durationSec: number;
};

export type TranscribeError = { error: string; status?: number };

function isError(r: TranscribeResult | TranscribeError): r is TranscribeError {
  return (r as TranscribeError).error !== undefined;
}

export { isError as isTranscribeError };

export async function transcribeWithWhisper(
  fileBytes: ArrayBuffer,
  filename: string,
  options?: { language?: string }
): Promise<TranscribeResult | TranscribeError> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return { error: 'missing_openai_key', status: 500 };

  const lang = options?.language ?? 'pt';

  const form = new FormData();
  form.append('file', new Blob([fileBytes]), filename);
  form.append('model', 'whisper-1');
  form.append('language', lang);
  form.append('response_format', 'verbose_json'); // gives segments + timestamps
  form.append('temperature', '0');

  let res: Response;
  try {
    res = await fetch(WHISPER_ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'whisper_network_error',
      status: 502,
    };
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    return { error: `whisper_failed: ${res.status} ${detail.slice(0, 200)}`, status: 502 };
  }

  const json = (await res.json()) as {
    text?: string;
    language?: string;
    duration?: number;
    segments?: TranscribeSegment[];
  };

  return {
    text: json.text ?? '',
    language: json.language ?? lang,
    durationSec: json.duration ?? 0,
    segments: json.segments ?? [],
  };
}

// Converte segments verbose_json em VTT (Web Video Text Tracks)
export function segmentsToVtt(segments: TranscribeSegment[]): string {
  const lines: string[] = ['WEBVTT', ''];
  for (const seg of segments) {
    lines.push(formatTimestamp(seg.start) + ' --> ' + formatTimestamp(seg.end));
    lines.push(seg.text.trim());
    lines.push('');
  }
  return lines.join('\n');
}

function pad2(n: number): string { return n < 10 ? '0' + n : String(n); }
function pad3(n: number): string { return n < 10 ? '00' + n : n < 100 ? '0' + n : String(n); }

function formatTimestamp(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec - Math.floor(sec)) * 1000);
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}.${pad3(ms)}`;
}

// Extrai o chunk de transcript ao redor de um timestamp T (segundos),
// pegando ±windowSec. Usado pelo Apex Inline Q&A.
export function chunkTranscriptAroundTimestamp(
  segments: TranscribeSegment[],
  timestampSec: number,
  windowSec = 60
): { chunk: string; startSec: number; endSec: number } {
  const start = Math.max(0, timestampSec - windowSec);
  const end = timestampSec + windowSec;
  const inWindow = segments.filter((s) => s.end >= start && s.start <= end);
  if (inWindow.length === 0) {
    return { chunk: '', startSec: start, endSec: end };
  }
  const chunk = inWindow.map((s) => s.text.trim()).join(' ');
  return {
    chunk,
    startSec: inWindow[0].start,
    endSec: inWindow[inWindow.length - 1].end,
  };
}

// Fallback: quando só tem transcript_text (sem segments), divide por sentenças
// e estima posição por proporção. Menos preciso mas funcional.
export function chunkPlainTranscriptByProportion(
  fullText: string,
  timestampSec: number,
  durationSec: number,
  windowChars = 600
): string {
  if (!fullText || durationSec <= 0) return fullText.slice(0, windowChars * 2);
  const ratio = Math.max(0, Math.min(1, timestampSec / durationSec));
  const center = Math.floor(fullText.length * ratio);
  const start = Math.max(0, center - windowChars);
  const end = Math.min(fullText.length, center + windowChars);
  return fullText.slice(start, end);
}
