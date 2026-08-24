// Apex Whisper v1 — 5 personas hard-coded com identidade visual e sonora.
//
// IDENTIDADE SONORA — 3 tiers de TTS:
//   1. SAMPLES (PersonaPicker): MP3 pré-renderizado em public/whisper/samples/
//      via msedge-tts (build-time) — 5 vozes Azure Neural totalmente diferentes.
//   2. LIVE (treino real): fallback Web Speech (default browser), futuro Edge TTS server.
//   3. PREMIUM (quando ELEVENLABS_API_KEY setada): voz Flash v2 personalizada.
//
// IDENTIDADE VISUAL — cada persona tem chromatic accent próprio mapeado nos
// brand accents oficiais (lime/orange/purple/red) do Design 2.0.

import { PERSONA_SLUGS, type Persona, type PersonaSlug } from "./types";

/** Accent visual usado no card da PersonaPicker. Mapeia pros brand accents existentes. */
export type PersonaAccent = "lime" | "orange" | "purple" | "red";

/** Prosody params Web Speech API (fallback quando MP3 sample não existe). */
export interface WebSpeechProsody {
  /** 0.5–2.0 — multiplier de velocidade da fala. Default 1.0. */
  rate: number;
  /** 0.0–2.0 — multiplier de altura tonal. Default 1.0. */
  pitch: number;
  /** 0.0–1.0 — volume. Default 1.0. */
  volume: number;
}

/** Persona extendida com metadados pra UI (sem alterar shape canônico). */
export interface PersonaWithVisuals extends Persona {
  /** 3-4 palavras que capturam a essência. */
  tagline: string;
  /** Chromatic accent pro card. */
  accent: PersonaAccent;
  /** Tom emocional dominante. */
  vibe: string;
  /** Azure Neural voice ID (msedge-tts) — usado pra render dos samples. */
  voice_id_azure: string;
  /**
   * Prosody Web Speech fallback. Quando MP3 sample não foi renderizado
   * ainda, PersonaPicker usa Web Speech com esses params pra diferenciar
   * as 5 personas auditivamente mesmo na voz pt-BR default do browser.
   */
  prosody: WebSpeechProsody;
}

const APEX: PersonaWithVisuals = {
  slug: "apex",
  name: "Apex",
  tagline: "Sinal limpo. Sem ruído.",
  vibe: "Neutro · técnico · direto",
  accent: "lime",
  voice_id_elevenlabs: "XB0fDUnXU5powFXDhCwa",
  voice_id_azure: "pt-BR-AntonioNeural",
  prosody: { rate: 1.0, pitch: 1.0, volume: 0.9 },
  prompt_addition:
    "Tom: neutro, técnico, direto. Sem emoji. Sem gírias. Sem expressões motivacionais clichês. Fala como um sistema preciso e respeitoso — cada palavra tem peso.",
  sample_text:
    "Próxima série: agachamento. Cinco repetições, oitenta quilos. Foco na execução.",
};

const CAROLINA: PersonaWithVisuals = {
  slug: "carolina",
  name: "Carolina",
  tagline: "Vai. Tu consegue.",
  vibe: "Motivadora · calorosa · presente",
  accent: "orange",
  voice_id_elevenlabs: "jsCqWAovK2LkecY7zXl4",
  voice_id_azure: "pt-BR-GiovannaNeural",
  prosody: { rate: 1.15, pitch: 1.2, volume: 1.0 },
  prompt_addition:
    "Tom: motivadora, encorajadora, calorosa de verdade. Usa 'vai', 'tu consegue', 'manda ver'. Zero cringe — sem 'guerreira', sem 'foco máximo'. Fala como uma amiga que treina junto e acredita em você.",
  sample_text:
    "Bora, próxima série. Tu manda nesse agachamento. Cinco com oitenta, foco e respira.",
};

const RAFAEL: PersonaWithVisuals = {
  slug: "rafael",
  name: "Rafael",
  tagline: "A forma manda. Sempre.",
  vibe: "Técnico-coach · grave · científico",
  accent: "lime",
  voice_id_elevenlabs: "CYw3kZ02Hs0563khs1Fj",
  voice_id_azure: "pt-BR-NicolauNeural",
  prosody: { rate: 0.92, pitch: 0.78, volume: 0.95 },
  prompt_addition:
    "Tom: técnico-coach. Explica o porquê quando tem espaço. Foco em forma, respiração e periodização. Sem motivacional barato — fala como personal experiente que respeita a inteligência do aluno.",
  sample_text:
    "Agachamento. Cinco repetições com oitenta. Profundidade até o paralelo. Respira no concêntrico.",
};

const JULIA: PersonaWithVisuals = {
  slug: "julia",
  name: "Júlia",
  tagline: "Sente. Respira. Continua.",
  vibe: "Zen · presente · sem pressa",
  accent: "purple",
  voice_id_elevenlabs: "oWAxZoHRU5BfLnJL3W7B",
  voice_id_azure: "pt-BR-ThalitaNeural",
  prosody: { rate: 0.85, pitch: 1.08, volume: 0.85 },
  prompt_addition:
    "Tom: zen, presente, sem pressa. Lembra de respirar, sentir o corpo, conectar mente e movimento. Cuidado pra não soar mole — sereno e firme, nunca preguiçoso.",
  sample_text:
    "Próxima série. Respira fundo. Cinco com oitenta, no seu ritmo. Sente cada repetição.",
};

const CAIO: PersonaWithVisuals = {
  slug: "caio",
  name: "Caio",
  tagline: "Bora que hoje é hoje.",
  vibe: "Energético · gym bro consciente",
  accent: "red",
  voice_id_elevenlabs: "TX3LPaxmHKxFdv7VOQHJ",
  voice_id_azure: "pt-BR-FabioNeural",
  prosody: { rate: 1.22, pitch: 0.88, volume: 1.0 },
  prompt_addition:
    "Tom: gym bro consciente. Empolgado mas sem toxicidade. Pode soltar 'vamo', 'tu tá pronto', 'manda ver'. Sem 'mano' excessivo. NUNCA usa termos tóxicos (no pain no gain, etc) ou linguagem que pressiona.",
  sample_text:
    "Vamo que vamo. Agachamento, cinco com oitenta. Tu tá pronto. Faz acontecer.",
};

/**
 * Registro de personas indexado pelo slug. Imutável.
 * Use `getPersona()` em runtime — typing aceita PersonaWithVisuals que
 * estende Persona (compatível com signatures antigas).
 */
export const PERSONAS = {
  apex: APEX,
  carolina: CAROLINA,
  rafael: RAFAEL,
  julia: JULIA,
  caio: CAIO,
} as const satisfies Record<PersonaSlug, PersonaWithVisuals>;

/**
 * Lookup defensivo: retorna persona pelo slug, ou Apex se slug inválido.
 */
export function getPersona(slug: string | null | undefined): PersonaWithVisuals {
  if (!slug) return PERSONAS.apex;
  return (PERSONAS as Record<string, PersonaWithVisuals>)[slug] ?? PERSONAS.apex;
}

/** Lista das 5 personas, ordem estável pra UI. */
export function listPersonas(): PersonaWithVisuals[] {
  return PERSONA_SLUGS.map((slug) => PERSONAS[slug]);
}

/** URL relativa do MP3 sample pré-renderizado (servido via public/). */
export function sampleUrl(slug: PersonaSlug): string {
  return `/whisper/samples/${slug}.mp3`;
}

export { PERSONA_SLUGS } from "./types";
export type { Persona, PersonaSlug } from "./types";
