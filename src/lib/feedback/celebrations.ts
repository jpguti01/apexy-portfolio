"use client";

// Pacote de micro-feedback: haptic (vibration), som curto (Web Audio),
// e confetti via canvas. Tudo nativo do browser, zero custo.
//
// Uso:
//   import { celebrate } from "@/lib/feedback/celebrations";
//   celebrate("small"); // log de refeicao/checkin
//   celebrate("medium"); // streak day
//   celebrate("big");    // PR / milestone / tier promotion

const STORAGE_KEY = "apex-feedback-enabled";

export type CelebrationKind = "tap" | "small" | "medium" | "big";

export function isFeedbackEnabled(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(STORAGE_KEY) !== "0";
}

export function setFeedbackEnabled(on: boolean): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, on ? "1" : "0");
}

// ---------- Haptic ----------
export function haptic(pattern: number | number[]): void {
  if (typeof window === "undefined") return;
  if (!("vibrate" in navigator)) return;
  if (!isFeedbackEnabled()) return;
  try { navigator.vibrate(pattern); } catch { /* noop */ }
}

// ---------- Sound (Web Audio synthetic) ----------
let audioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx: typeof AudioContext =
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ?? window.AudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  return audioCtx;
}

function playTone(freq: number, durationMs: number, type: OscillatorType = "sine", volume = 0.08): void {
  if (!isFeedbackEnabled()) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = type;
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000 + 0.02);
  } catch { /* noop */ }
}

function playChord(freqs: number[], durationMs: number, delayMs = 60): void {
  freqs.forEach((f, i) => setTimeout(() => playTone(f, durationMs, "triangle", 0.06), i * delayMs));
}

// ---------- Confetti (canvas minimalista, sem deps) ----------
interface Particle {
  x: number; y: number; vx: number; vy: number;
  color: string; size: number; rot: number; vrot: number;
  life: number;
}

const COLORS = ["#d4f56a", "#a855f7", "#f97316", "#b57cf5", "#f43f5e", "#fbbf24"];

function fireConfetti(count: number, originY = 0.7): void {
  if (typeof window === "undefined") return;
  if (!isFeedbackEnabled()) return;

  const canvas = document.createElement("canvas");
  canvas.style.position = "fixed";
  canvas.style.inset = "0";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.pointerEvents = "none";
  canvas.style.zIndex = "9999";
  canvas.width = window.innerWidth * window.devicePixelRatio;
  canvas.height = window.innerHeight * window.devicePixelRatio;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    document.body.removeChild(canvas);
    return;
  }
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

  const particles: Particle[] = [];
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight * originY;
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9;
    const speed = 6 + Math.random() * 8;
    particles.push({
      x: cx + (Math.random() - 0.5) * 40,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      size: 4 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.3,
      life: 1,
    });
  }

  const gravity = 0.35;
  const drag = 0.985;
  const fade = 0.012;

  let frame = 0;
  function tick() {
    if (!ctx) return;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    let alive = 0;
    for (const p of particles) {
      if (p.life <= 0) continue;
      alive++;
      p.vy += gravity;
      p.vx *= drag;
      p.vy *= drag;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      p.life -= fade;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.5);
      ctx.restore();
    }
    frame++;
    if (alive > 0 && frame < 360) {
      requestAnimationFrame(tick);
    } else {
      canvas.remove();
    }
  }
  requestAnimationFrame(tick);
}

// ---------- Composer ----------
export function celebrate(kind: CelebrationKind): void {
  switch (kind) {
    case "tap":
      haptic(8);
      playTone(880, 60, "sine", 0.05);
      break;
    case "small":
      haptic([10, 30, 10]);
      playTone(660, 80, "triangle", 0.07);
      playTone(990, 100, "triangle", 0.06);
      break;
    case "medium":
      haptic([15, 40, 15, 40, 25]);
      playChord([523, 659, 784], 200, 70); // C5 E5 G5
      fireConfetti(40);
      break;
    case "big":
      haptic([20, 30, 20, 30, 20, 30, 80]);
      playChord([523, 659, 784, 1047], 280, 80); // C5 E5 G5 C6
      fireConfetti(120, 0.75);
      break;
  }
}
