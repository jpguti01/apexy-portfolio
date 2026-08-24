// Apex Whisper v1 — wrapper de TTS server-side com fallback gracioso.
//
// Modelo:
// - Se ELEVENLABS_API_KEY está setada: chama ElevenLabs Flash v2 e retorna
//   { audio_base64, mock: false }.
// - Se NÃO está setada (dev local sem conta paid): retorna
//   { audio_base64: null, mock: true }. O cliente pode usar Web Speech API
//   nativa do browser como fallback (já existe no projeto via Voice Mode).
// Isso permite desenvolver e testar todo o pipeline sem precisar pagar
// ElevenLabs ainda; quando a key é setada, áudio real flui automaticamente.

export interface TtsResult {
  audio_base64: string | null;
  mock: boolean;
  ms: number;
  /** Voice ID que foi usado (ou pretendido, em mock). */
  voice_id: string;
}

const ELEVENLABS_BASE = "https://api.elevenlabs.io/v1";
const MODEL_ID = "eleven_flash_v2_5";
const OUTPUT_FORMAT = "mp3_44100_128";

/**
 * Sintetiza fala. Em modo mock (sem ELEVENLABS_API_KEY), retorna
 * audio_base64 = null + mock = true. Cliente decide o que fazer.
 */
export async function synthesizeUtterance(opts: {
  text: string;
  voice_id: string;
  /** Timeout em ms. Default 10s. */
  timeoutMs?: number;
}): Promise<TtsResult> {
  const t0 = Date.now();
  const apiKey = process.env.ELEVENLABS_API_KEY;

  if (!apiKey) {
    // Modo mock: não chama ElevenLabs. Cliente cai pra Web Speech API.
    return {
      audio_base64: null,
      mock: true,
      ms: 0,
      voice_id: opts.voice_id,
    };
  }

  const baseUrl = process.env.ELEVENLABS_API_BASE_URL ?? ELEVENLABS_BASE;
  const url = `${baseUrl}/text-to-speech/${encodeURIComponent(opts.voice_id)}?output_format=${OUTPUT_FORMAT}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), opts.timeoutMs ?? 10_000);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        text: opts.text,
        model_id: MODEL_ID,
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.8,
          style: 0.2,
          use_speaker_boost: true,
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(
        `elevenlabs_${res.status}: ${body.slice(0, 200)}`
      );
    }

    const buf = await res.arrayBuffer();
    const base64 = Buffer.from(buf).toString("base64");

    return {
      audio_base64: base64,
      mock: false,
      ms: Date.now() - t0,
      voice_id: opts.voice_id,
    };
  } finally {
    clearTimeout(timeout);
  }
}
