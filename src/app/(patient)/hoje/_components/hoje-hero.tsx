"use client";

import { Dumbbell, Plus } from "lucide-react";
import type { CheckinState, WorkoutHeroState } from "@/lib/hoje/types";
import { DailyAffirmationCard } from "@/components/patient/hoje/daily-affirmation-card";
import { MealPlateArt } from "@/components/patient/meal-plate-art";
import { CheckinPill } from "./checkin-pill";
import { WorkoutHeroCard } from "./workout-hero-card";

interface Props {
  patientName: string;
  todayLabel: string;
  todayHuman: string;
  todayIso: string;
  patientId: string;
  workout: WorkoutHeroState;
  checkin: CheckinState;
}

export function HojeHero({
  patientName,
  todayLabel,
  todayHuman,
  todayIso,
  patientId,
  workout,
  checkin,
}: Props) {
  const firstName = patientName.split(" ")[0] ?? "Atleta";
  const initials = (firstName[0] ?? "?").toUpperCase();

  function openQuickActions() {
    window.dispatchEvent(new Event("apex:quick-add-toggle"));
  }

  return (
    <section className="relative space-y-5 overflow-hidden pt-2" aria-label="Visão geral do dia">
      <div className="pointer-events-none absolute -right-4 -top-4 h-36 w-48 opacity-90" aria-hidden="true">
        <MealPlateArt tone="fresh" className="absolute right-1 top-5 h-24 w-24 rotate-[10deg]" />
        <Dumbbell className="absolute right-24 top-3 rotate-[-22deg] text-slate-300/35" size={54} strokeWidth={1.8} />
      </div>

      <header className="relative z-10 flex items-start gap-3">
        <button
          type="button"
          onClick={openQuickActions}
          aria-label="Abrir ações rápidas"
          className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.07] font-syne text-lg font-bold text-text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-transform active:scale-95"
        >
          {initials}
          <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border border-white/20 bg-[linear-gradient(135deg,#2b2b2d,#0f0f10)] text-white shadow-[0_0_18px_rgba(255,255,255,0.18)]">
            <Plus size={14} strokeWidth={2.6} />
          </span>
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-lg leading-none text-text-muted">Olá, {firstName}</p>
          <h1 className="mt-1 font-syne text-[42px] font-extrabold leading-[0.92] tracking-normal text-text-primary">
            Hoje
          </h1>
          <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-text-muted">
            {todayHuman}
          </p>
        </div>
      </header>

      <DailyAffirmationCard />
      <WorkoutHeroCard state={workout} todayLabel={todayLabel} />
      <CheckinPill patientId={patientId} initial={checkin} todayIso={todayIso} />
    </section>
  );
}
