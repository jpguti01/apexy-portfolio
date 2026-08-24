"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Share2, ChevronRight, History, Flame, Activity, Dumbbell, Clock } from "lucide-react";
import Link from "next/link";
import type { SessionState } from "@/lib/workout-execution/types";
import type { ShareCardInput } from "@/lib/share-card";
import { ShareCardModal } from "@/components/patient/share/share-card-modal";
import { haptic } from "@/lib/feedback/celebrations";

interface Props {
  state: SessionState;
  patientName: string;
  patientHandle?: string | null;
  patientAvatarUrl?: string | null;
  patientWeightKg?: number | null;
  workoutTitle: string;
  completionId: string | null;
}

const DEFAULT_WEIGHT_KG = 75;
const STRENGTH_MET = 5; // intensidade média treino força (compendium MET)

function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

function estimateCalories(durationMs: number, weightKg: number): number {
  const hours = durationMs / 3_600_000;
  return Math.round(STRENGTH_MET * weightKg * hours);
}

function intensityLabel(volumeKg: number, durationMin: number): { label: string; color: string } {
  if (durationMin <= 0) return { label: "—", color: "var(--color-muted)" };
  const density = volumeKg / durationMin; // kg/min
  if (density < 50) return { label: "LEVE", color: "#7d9cff" };
  if (density < 150) return { label: "MODERADA", color: "#d4f56a" };
  return { label: "ALTA", color: "#ff8aa1" };
}

function computeStats(state: SessionState) {
  let totalVolumeKg = 0;
  let exercisesDone = 0;
  let totalSets = 0;
  let totalReps = 0;
  for (const exId in state.logs) {
    const sets = state.logs[exId];
    if (sets.length === 0) continue;
    exercisesDone++;
    totalSets += sets.length;
    for (const s of sets) {
      totalVolumeKg += (s.weightKg ?? 0) * (s.reps ?? 0);
      totalReps += s.reps ?? 0;
    }
  }
  return { totalVolumeKg, exercisesDone, totalSets, totalReps };
}

export function CompletionScreen({
  state,
  patientName,
  patientHandle,
  patientAvatarUrl,
  patientWeightKg,
  workoutTitle,
  completionId,
}: Props) {
  const router = useRouter();
  const startedMs = new Date(state.startedAt).getTime();
  const [now] = useState(() => Date.now());
  const durationMs = now - startedMs;
  const durationMin = Math.max(1, Math.round(durationMs / 60000));
  const { totalVolumeKg, exercisesDone, totalSets, totalReps } = computeStats(state);
  const calories = estimateCalories(durationMs, patientWeightKg ?? DEFAULT_WEIGHT_KG);
  const intensity = intensityLabel(totalVolumeKg, durationMin);

  const [shareInput, setShareInput] = useState<Omit<ShareCardInput, "pumpShotDataUrl"> | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const fetchingRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    haptic([20, 40, 20, 40, 80]);
    (async () => {
      try {
        const confetti = (await import("canvas-confetti")).default;
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.85 },
          colors: ["#d4f56a", "#d4f56a", "#f4f1ea"],
          ticks: 200,
        });
      } catch {}
    })();
  }, []);

  async function handleOpenShare() {
    if (!completionId) {
      alert("Treino ainda salvando — tenta de novo em 1s");
      return;
    }
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    try {
      const res = await fetch("/api/share-card/build-input", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completionId }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      setShareInput({
        patientName,
        patientHandle: patientHandle ?? null,
        patientAvatarUrl: patientAvatarUrl ?? null,
        workoutTitle,
        date: new Date(),
        durationMin: payload.durationMin,
        totalVolumeKg: payload.totalVolumeKg,
        exercisesCount: payload.exercisesCount,
        exercises: payload.exercises,
        highlight: payload.highlight,
        hr: payload.hr,
      });
      setShareOpen(true);
    } catch (e) {
      console.error("build-input failed", e);
      alert("Não consegui montar o card. Tenta de novo.");
    } finally {
      fetchingRef.current = false;
    }
  }

  const content = (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col px-5 overflow-y-auto"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 9999,
        background: "#1a1a1f",
        paddingTop: "max(2rem, env(safe-area-inset-top))",
        paddingBottom: "max(7rem, env(safe-area-inset-bottom))",
      }}
    >
      <header className="text-center mb-6">
        <p className="text-xs uppercase tracking-wider text-brand-primary mb-2">Treino completo</p>
        <h1 className="font-syne text-3xl font-semibold text-text-primary leading-tight">
          Mais um treino concluído!
        </h1>
        <p className="text-sm text-text-muted mt-2">{workoutTitle}</p>
      </header>

      {/* ── Hero metrics: 4 cards (Tempo, Calorias, Volume, Intensidade) ── */}
      <section className="grid grid-cols-2 gap-3 mb-4">
        <StatCard icon={<Clock size={14} />} label="TEMPO" value={formatDuration(durationMs)} />
        <StatCard icon={<Flame size={14} />} label="CALORIAS" value={`${calories} kcal`} />
        <StatCard icon={<Dumbbell size={14} />} label="VOLUME" value={`${totalVolumeKg.toLocaleString("pt-BR")}kg`} />
        <StatCard
          icon={<Activity size={14} />}
          label="INTENSIDADE"
          value={intensity.label}
          valueColor={intensity.color}
        />
      </section>

      {/* ── Sub-stats row ── */}
      <section className="rounded-card border border-[var(--color-border)] bg-surface p-3 mb-6 grid grid-cols-3 gap-2 text-center">
        <SubStat label="Exercícios" value={String(exercisesDone)} />
        <SubStat label="Séries" value={String(totalSets)} />
        <SubStat label="Repetições" value={String(totalReps)} />
      </section>

      {/* ── Resumo por exercício ── */}
      {state.exercises.length > 0 ? (
        <section className="rounded-card border border-[var(--color-border)] bg-surface p-4 mb-6">
          <p className="text-xs uppercase tracking-wider text-text-faint mb-3">Exercícios</p>
          <ul className="space-y-2.5">
            {state.exercises.map((ex) => {
              const sets = state.logs[ex.id] ?? [];
              if (sets.length === 0) return null;
              const sumKg = sets.reduce((acc, s) => acc + (s.weightKg ?? 0), 0);
              const avgKg = sets.length > 0 ? Math.round(sumKg / sets.length) : 0;
              return (
                <li key={ex.id} className="flex items-center justify-between text-sm">
                  <span className="text-text-primary truncate flex-1">{ex.name}</span>
                  <span className="text-xs text-text-muted font-mono ml-2 whitespace-nowrap">
                    {sets.length}×{Math.round(sets.reduce((a, s) => a + (s.reps ?? 0), 0) / sets.length)} · {avgKg}kg
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <section className="rounded-card border border-[var(--color-border)] bg-surface p-4 mb-6 text-center">
          <p className="text-sm text-text-muted">
            Detalhes do treino não carregaram nessa tela.
            {completionId && (
              <>
                {" "}
                <Link href={`/treino/historico/${completionId}`} className="text-brand-primary underline">
                  Ver no histórico
                </Link>
                .
              </>
            )}
          </p>
        </section>
      )}

      <div className="mt-auto flex flex-col gap-3">
        <button
          type="button"
          onClick={handleOpenShare}
          className="w-full h-14 rounded-card bg-brand-primary text-app-bg font-semibold flex items-center justify-center gap-2"
          style={{ boxShadow: "0 0 28px rgba(212,245,106,0.3)" }}
        >
          <Share2 size={16} aria-hidden="true" />
          Compartilhar no Instagram
        </button>
        {completionId && (
          <Link
            href={`/treino/historico/${completionId}`}
            className="w-full h-12 rounded-card border border-[var(--color-border)] text-text-primary flex items-center justify-center gap-1.5 text-sm"
          >
            <History size={14} aria-hidden="true" />
            Ver no histórico
          </Link>
        )}
        <button
          type="button"
          onClick={() => router.push("/hoje")}
          className="w-full h-12 rounded-card border border-[var(--color-border)] text-text-primary flex items-center justify-center gap-1.5 text-sm"
        >
          Voltar pro Hoje <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </motion.div>
  );

  // Portal pra document.body — evita ficar preso em containing block de ancestor
  // com transform/filter (bug conhecido em PatientShell — ver memory).
  if (!mounted) return null;

  return (
    <>
      {createPortal(content, document.body)}
      {shareInput && (
        <ShareCardModal open={shareOpen} onClose={() => setShareOpen(false)} input={shareInput} />
      )}
    </>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Sub-componentes locais
// ────────────────────────────────────────────────────────────────────────────

function StatCard({
  icon,
  label,
  value,
  valueColor,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <div className="rounded-card border border-[var(--color-border)] bg-surface p-3.5">
      <div className="flex items-center gap-1.5 text-text-faint mb-1.5">
        {icon}
        <p className="text-[10px] uppercase tracking-wider">{label}</p>
      </div>
      <p
        className="font-syne text-2xl font-bold tabular-nums"
        style={{ color: valueColor ?? "var(--color-primary)" }}
      >
        {value}
      </p>
    </div>
  );
}

function SubStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-syne text-lg font-semibold text-text-primary tabular-nums">{value}</p>
      <p className="text-[10px] text-text-faint uppercase tracking-wider mt-0.5">{label}</p>
    </div>
  );
}
