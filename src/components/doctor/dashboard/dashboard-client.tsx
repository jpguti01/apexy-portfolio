'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { DashboardStatCard, type StatPatientAvatar, type StatVisual } from './stat-card';
import { HeroGreeting } from './hero-greeting';
import { NextConsultation, type NextAppt } from './next-consultation';
import { BriefingModal } from './briefing-modal';
import type { AttentionItem } from '@/lib/doctor/dashboard-alerts';

export type StatCardData = {
  label: string;
  value: number | string;
  hint?: string;
  rgb: string;
  href: string;
  visual: StatVisual;
  pulse?: boolean;
  prefix?: string;
  suffix?: string;
  sparkline?: number[];
  patientAvatars?: StatPatientAvatar[];
};

type Props = {
  doctorName: string;
  consultasHoje: number;
  attentionItems: AttentionItem[];
  weeklyAdherencePct: number;
  nextAppointment: NextAppt | null;
  stats: StatCardData[];
  /** Conteudo das secoes existentes que nao foram tocadas pela refresh. */
  legacy: React.ReactNode;
};

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.15 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] } },
};

export function DashboardClient({
  doctorName, consultasHoje, attentionItems, weeklyAdherencePct,
  nextAppointment, stats, legacy,
}: Props) {
  const [briefingOpen, setBriefingOpen] = useState(false);

  return (
    <div data-design="2.0" className="max-w-7xl mx-auto space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <HeroGreeting
            doctorName={doctorName}
            consultasHoje={consultasHoje}
            attentionCount={attentionItems.length}
            weeklyAdherencePct={weeklyAdherencePct}
            onOpenBriefing={() => setBriefingOpen(true)}
          />
        </div>
        <NextConsultation appointment={nextAppointment} />
      </div>

      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 items-start"
        variants={containerVariants}
        initial="hidden"
        animate="show"
      >
        {stats.map(s => {
          return (
            <motion.div key={s.label} variants={itemVariants}>
              <DashboardStatCard
                label={s.label}
                value={s.value}
                hint={s.hint}
                rgb={s.rgb}
                href={s.href}
                visual={s.visual}
                pulse={s.pulse}
                prefix={s.prefix}
                suffix={s.suffix}
                sparkline={s.sparkline}
                patientAvatars={s.patientAvatars}
              />
            </motion.div>
          );
        })}
      </motion.div>

      {legacy}

      {briefingOpen && (
        <BriefingModal items={attentionItems} onClose={() => setBriefingOpen(false)} />
      )}
    </div>
  );
}
