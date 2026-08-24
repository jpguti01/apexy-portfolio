"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, Check, ChevronDown, Flame, Moon, Scale } from "lucide-react";
import { useRouter } from "next/navigation";
import { checkAndReturnAchievements } from "@/lib/achievements/actions";
import { awardCheckinTokenIfEligible } from "@/lib/tokens/actions";
import { cn } from "@/lib/utils";
import { useAchievements } from "./achievement-provider";
import { MoodSelector } from "./checkin/mood-selector";
import type { MoodValue } from "@/lib/checkin/mood-labels";
import { WearableBadge } from "@/components/patient/wearables/wearable-badge";
import { PushOptInToast } from "./push/push-opt-in-toast";
import { celebrate as feedbackCelebrate } from "@/lib/feedback/celebrations";

interface CheckinFormProps {
  patientId: string;
  date: string;
  streak?: number;
  initialData: {
    weight_kg: number | null;
    sleep_hours: number | null;
    mood: number | null;
    data_origin?: string | null;
  } | null;
}

export function CheckinForm({ patientId, date, streak, initialData }: CheckinFormProps) {
  const [open, setOpen] = useState(!initialData);
  const [weight, setWeight] = useState(initialData?.weight_kg?.toString() ?? "");
  const [sleep, setSleep] = useState(initialData?.sleep_hours?.toString() ?? "");
  const [mood, setMood] = useState<number>(initialData?.mood ?? 0);
  const [saved, setSaved] = useState(!!initialData);
  const [showSaved, setShowSaved] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showPushOptIn, setShowPushOptIn] = useState(false);
  const router = useRouter();
  const { celebrate, notifyToken } = useAchievements();

  function save() {
    setSaveError(null);
    startTransition(async () => {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          weight_kg: weight ? parseFloat(weight) : null,
          sleep_hours: sleep ? parseFloat(sleep) : null,
          mood: mood || null,
        }),
      });

      if (!res.ok) {
        setSaveError("Não foi possível salvar. Tente novamente.");
        return;
      }

      // Best-effort: token de check-in só credita se peso foi registrado.
      // daily_cap=1 protege contra duplicidade. Não bloqueia o sucesso do save.
      const hasWeight = !!weight;
      if (hasWeight) {
        try {
          const tokenRes = await awardCheckinTokenIfEligible({ patientId, date, hasWeight });
          if (tokenRes.ok && tokenRes.tokenEarn) {
            notifyToken({
              delta: tokenRes.tokenEarn.delta,
              reasonLabel: tokenRes.tokenEarn.reason_label,
            });
          }
        } catch (tokenErr) {
          console.warn("[checkin-form] token award failed", tokenErr);
        }
      }

      const newAchievements = await checkAndReturnAchievements(patientId, ["daily", "body"]);
      if (newAchievements.length > 0) {
        celebrate(newAchievements, patientId);
        feedbackCelebrate("big");
      } else {
        feedbackCelebrate("small");
      }

      setSaved(true);
      setShowSaved(true);
      setTimeout(() => setShowSaved(false), 2000);
      setOpen(false);
      router.refresh();

      // Invalida cache de insights do Apex (best-effort, falha silenciosa)
      fetch('/api/apex/insights/invalidate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ eventType: 'checkin_saved' }),
      }).catch(() => {})

      setShowPushOptIn(true)
    });
  }

  return (
    <>
    <motion.div id="checkin" layout className="apex-card overflow-hidden">
      <AnimatePresence>
        {showSaved && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mx-5 mt-5 inline-flex items-center gap-2 rounded-full border border-brand-primary/25 bg-brand-primary/10 px-3 py-1.5 text-xs font-semibold text-brand-primary"
          >
            <Check size={13} /> Check-in salvo
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="group flex w-full items-center justify-between gap-4 p-5 text-left"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="apex-icon-tile flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-[16px]">
            <Activity size={18} className="text-brand-primary" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="heading-card text-lg">Check-in diário</h2>
              {saved && (
                <span className="rounded-full border border-brand-primary/20 bg-brand-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-brand-primary">
                  Feito
                </span>
              )}
            </div>
            <p className="meta mt-0.5">Peso, sono e humor em menos de 1 minuto</p>
          </div>
        </div>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-[var(--material-control)] text-text-muted transition-colors group-hover:text-text-primary"
        >
          <ChevronDown size={18} />
        </motion.span>
      </button>

      {streak != null && streak >= 2 && (
        <div className="mx-5 mb-4 inline-flex items-center gap-1.5 rounded-full border border-brand-orange/20 bg-brand-orange/10 px-2.5 py-1 text-xs font-semibold tracking-wide text-brand-orange">
          <Flame size={12} />
          {streak} dia{streak !== 1 ? "s" : ""} de sequência
        </div>
      )}

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
            className="overflow-hidden"
          >
            <div className="space-y-4 border-t border-[var(--color-border)] px-5 pb-5 pt-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="field-shell group">
                  <Scale
                    size={18}
                    className="text-text-muted transition-colors group-focus-within:text-brand-primary"
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    placeholder="Peso"
                    value={weight}
                    onChange={(e) => { setWeight(e.target.value); setSaved(false); }}
                    className="numeric min-w-0 flex-1 bg-transparent text-base text-text-primary outline-none placeholder:text-text-muted"
                  />
                  <span className="text-xs uppercase tracking-widest text-text-faint">kg</span>
                </label>

                <div className="flex flex-col gap-1">
                  {initialData?.data_origin && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-text-muted">Sono</span>
                      <WearableBadge provider={initialData.data_origin} />
                    </div>
                  )}
                  <label className="field-shell group">
                    <Moon
                      size={18}
                      className="text-text-muted transition-colors group-focus-within:text-brand-primary"
                    />
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      placeholder="Sono"
                      value={sleep}
                      onChange={(e) => { setSleep(e.target.value); setSaved(false); }}
                      className="numeric min-w-0 flex-1 bg-transparent text-base text-text-primary outline-none placeholder:text-text-muted"
                    />
                    <span className="text-xs uppercase tracking-widest text-text-faint">h</span>
                  </label>
                </div>
              </div>

              <div>
                <p className="label-eyebrow mb-3">Como você se sente agora</p>
                <MoodSelector
                  value={mood || null}
                  onChange={(m: MoodValue) => { setMood(m); setSaved(false); }}
                  disabled={isPending}
                />
              </div>

              {saveError && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="body-sm rounded-input border border-danger/30 bg-danger/10 px-3 py-2.5 text-danger"
                >
                  {saveError}
                </motion.p>
              )}

              <motion.button
                whileTap={{ scale: 0.985 }}
                onClick={save}
                disabled={isPending}
                className={cn(
                  "btn-primary flex items-center justify-center gap-2",
                  saved && !isPending && "opacity-85",
                )}
              >
                {saved && !isPending ? (
                  <><Check size={16} /> Check-in salvo</>
                ) : isPending ? (
                  "Salvando..."
                ) : (
                  "Salvar check-in"
                )}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
    <PushOptInToast show={showPushOptIn} />
    </>
  );
}
