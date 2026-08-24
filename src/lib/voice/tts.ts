"use client";

const STORAGE_KEY = "apex-voice-tts-enabled";

export function isTtsEnabled(): boolean {
  if (typeof window === "undefined") return false;
  if (!("speechSynthesis" in window)) return false;
  // Default ON, persistido localmente
  const v = localStorage.getItem(STORAGE_KEY);
  return v !== "0";
}

export function setTtsEnabled(on: boolean): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, on ? "1" : "0");
}

let cachedVoice: SpeechSynthesisVoice | null = null;

function pickPtVoice(): SpeechSynthesisVoice | null {
  if (cachedVoice) return cachedVoice;
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  // Prefer pt-BR, fallback pra qualquer pt-*, fallback null (browser usa default)
  const ptBr = voices.find((v) => v.lang === "pt-BR");
  if (ptBr) { cachedVoice = ptBr; return ptBr; }
  const ptAny = voices.find((v) => v.lang.startsWith("pt"));
  if (ptAny) { cachedVoice = ptAny; return ptAny; }
  return null;
}

/** Fala o texto em PT-BR usando Web Speech API (gratuito). No-op se desabilitado. */
export function speak(text: string): void {
  if (typeof window === "undefined") return;
  if (!("speechSynthesis" in window)) return;
  if (!isTtsEnabled()) return;
  if (!text.trim()) return;

  // Cancela qualquer fala anterior
  window.speechSynthesis.cancel();

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "pt-BR";
  utter.rate = 1.05;
  utter.pitch = 1.0;
  utter.volume = 0.9;
  const voice = pickPtVoice();
  if (voice) utter.voice = voice;
  window.speechSynthesis.speak(utter);
}

/** Para qualquer fala em andamento. */
export function stopSpeaking(): void {
  if (typeof window === "undefined") return;
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
}
