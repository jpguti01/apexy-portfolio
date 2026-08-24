"use client";

// Apex Whisper v1 — voice picker inteligente pro Web Speech API.
//
// Problema: pegar a primeira voz pt-BR retorna geralmente Microsoft Daniel
// (masculino) — então Carolina/Júlia soam masculinas. Solução: classificar
// vozes disponíveis por gênero (via nome conhecido) e escolher
// intencionalmente por persona.
//
// Vozes pt-BR comuns por plataforma:
// - Windows Edge: Daniel (M), Maria (F)
// - Chrome Windows: Microsoft Daniel/Maria + Google português do Brasil (M/F varia)
// - macOS Safari: Luciana (F), Joana (F), Felipe (M)
// - Android Chrome: Google português Brasil + sintéticas Samsung
// - iOS Safari: Luciana (F), Joana (F)
//
// Quando duas vozes do mesmo gênero existem, mapeamos pra dar variação
// adicional entre Carolina ↔ Júlia e Apex ↔ Rafael ↔ Caio.

import type { PersonaSlug } from "./types";

/** Categorização de gênero baseado em nomes conhecidos de vozes TTS pt-BR. */
const KNOWN_MALE_NAMES = [
  "daniel", "felipe", "antonio", "ricardo", "luiz", "joão",
  "fabio", "pedro", "rafael", "nicolau", "humberto", "donato",
  "julio", "valerio",
];

const KNOWN_FEMALE_NAMES = [
  "maria", "luciana", "joana", "camila", "vitória", "victoria",
  "francisca", "brenda", "elza", "giovanna", "leila", "leticia",
  "letícia", "manuela", "thalita", "yara",
];

function classifyVoice(v: SpeechSynthesisVoice): "male" | "female" | "unknown" {
  const name = v.name.toLowerCase();
  for (const n of KNOWN_MALE_NAMES) if (name.includes(n)) return "male";
  for (const n of KNOWN_FEMALE_NAMES) if (name.includes(n)) return "female";
  return "unknown";
}

/**
 * Pega todas vozes pt-BR (ou pt-* fallback) e separa por gênero.
 * Voices marcadas "unknown" vão pra ambos os pools como fallback.
 */
function getPortugueseVoicePools(): {
  male: SpeechSynthesisVoice[];
  female: SpeechSynthesisVoice[];
  any: SpeechSynthesisVoice[];
} {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { male: [], female: [], any: [] };
  }
  const all = window.speechSynthesis.getVoices();
  const ptBr = all.filter((v) => v.lang === "pt-BR");
  const ptAny = all.filter((v) => v.lang.startsWith("pt"));
  const pool = ptBr.length > 0 ? ptBr : ptAny;

  const male: SpeechSynthesisVoice[] = [];
  const female: SpeechSynthesisVoice[] = [];
  const unknown: SpeechSynthesisVoice[] = [];

  for (const v of pool) {
    const g = classifyVoice(v);
    if (g === "male") male.push(v);
    else if (g === "female") female.push(v);
    else unknown.push(v);
  }
  return {
    male: male.length > 0 ? male : unknown.length > 0 ? unknown : pool,
    female: female.length > 0 ? female : unknown.length > 0 ? unknown : pool,
    any: pool,
  };
}

/**
 * Gender intencional de cada persona — determina qual pool consultar.
 * Independente de prosody.
 */
const PERSONA_GENDER: Record<PersonaSlug, "male" | "female"> = {
  apex: "male",
  carolina: "female",
  rafael: "male",
  julia: "female",
  caio: "male",
};

/**
 * Ordem dentro do pool — se houver múltiplas vozes do mesmo gênero,
 * cada persona pega uma diferente (modulo length). Garante que se
 * existirem 2 vozes femininas, Carolina e Júlia pegam vozes
 * diferentes; se existirem 3 masculinas, Apex/Rafael/Caio também.
 */
const PERSONA_INDEX_IN_POOL: Record<PersonaSlug, number> = {
  apex: 0,
  rafael: 1,
  caio: 2,
  carolina: 0,
  julia: 1,
};

/**
 * Retorna a voz Web Speech mais adequada pra persona.
 * Null se não há voices ou ambiente sem speechSynthesis.
 */
export function pickVoiceForPersona(
  slug: PersonaSlug,
): SpeechSynthesisVoice | null {
  const pools = getPortugueseVoicePools();
  const gender = PERSONA_GENDER[slug];
  const pool = gender === "male" ? pools.male : pools.female;
  if (pool.length === 0) return null;
  const idx = PERSONA_INDEX_IN_POOL[slug] % pool.length;
  return pool[idx];
}

/**
 * Helper de debug — retorna info legível sobre voices disponíveis,
 * útil pra inspecionar no console em diferentes browsers/OSs.
 */
export function debugAvailableVoices(): {
  available: { name: string; lang: string; gender: string }[];
  mapping: Record<PersonaSlug, string>;
} {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return {
      available: [],
      mapping: { apex: "n/a", carolina: "n/a", rafael: "n/a", julia: "n/a", caio: "n/a" },
    };
  }
  const all = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith("pt"));
  const available = all.map((v) => ({
    name: v.name,
    lang: v.lang,
    gender: classifyVoice(v),
  }));
  const slugs: PersonaSlug[] = ["apex", "carolina", "rafael", "julia", "caio"];
  const mapping = Object.fromEntries(
    slugs.map((s) => [s, pickVoiceForPersona(s)?.name ?? "(none)"]),
  ) as Record<PersonaSlug, string>;
  return { available, mapping };
}
