'use client';

import { useState } from 'react';
import type { Tables } from '@/types/database';
import type { Checkpoint } from '@/lib/cockpit/checkpoints';
import type { MacroTotals } from '@/lib/cockpit/macros';
import type { CheckinRow } from '@/lib/adesao/score';
import { BodyComposition } from '../patient-cockpit/widgets/body-composition';
import { WearableBiomarkers } from '../patient-cockpit/widgets/wearable-biomarkers';
import { AdherenceHeatmap } from '../patient-cockpit/widgets/adherence-heatmap';
import { MacrosTarget } from '../patient-cockpit/widgets/macros-target';
import { UpcomingCheckpoints } from '../patient-cockpit/widgets/upcoming-checkpoints';
import { AddMilestoneModal } from '../patient-cockpit/modals/add-milestone-modal';
import { ScheduleExamModal } from '../patient-cockpit/modals/schedule-exam-modal';

type Props = {
  patientId: string;
  doctorId: string;
  todayStr: string;
  streakDays: number;
  checkins: CheckinRow[];
  bodyComps: Tables<'body_compositions'>[];
  checkpoints: Checkpoint[];
  macroTotals: MacroTotals | null;
  junctionConnected: boolean;
};

export function OverviewSection(props: Props) {
  const [milestoneOpen, setMilestoneOpen] = useState(false);
  const [examOpen, setExamOpen] = useState(false);

  const recent7d = props.checkins.filter((c) => {
    const d = new Date(c.date + 'T00:00:00').getTime();
    return d >= Date.now() - 7 * 24 * 60 * 60 * 1000;
  });

  return (
    <div data-design="2.0" className="space-y-4">
      <BodyComposition bodyComps={props.bodyComps} checkins={props.checkins} />

      <AdherenceHeatmap
        checkins={props.checkins}
        todayStr={props.todayStr}
        streakDays={props.streakDays}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <WearableBiomarkers connected={props.junctionConnected} recentCheckins={recent7d} />
        <UpcomingCheckpoints
          checkpoints={props.checkpoints}
          onAddMilestone={() => setMilestoneOpen(true)}
          onScheduleExam={() => setExamOpen(true)}
        />
        <MacrosTarget totals={props.macroTotals} patientId={props.patientId} />
      </div>

      {milestoneOpen && (
        <AddMilestoneModal
          patientId={props.patientId}
          doctorId={props.doctorId}
          onClose={() => setMilestoneOpen(false)}
        />
      )}
      {examOpen && (
        <ScheduleExamModal
          patientId={props.patientId}
          doctorId={props.doctorId}
          onClose={() => setExamOpen(false)}
        />
      )}
    </div>
  );
}
