export interface AlertItem {
  id: string;
  kind: "patient_inactive" | "invite_expiring" | "invite_expired" | "payment_overdue" | "payment_stale" | "feedback_unanswered";
  severity: "critical" | "warning";
  title: string;
  context: string;
  primaryCta?: { label: string; action: string; payload?: Record<string, unknown> };
  secondaryCta?: { label: string; href: string };
  createdAt: string;
}

export interface PulseKpi {
  id: string;
  label: string;
  value: string;
  delta?: string;
  status: "healthy" | "warning" | "alert" | "neutral";
  href?: string;
}

export interface TimelineEvent {
  id: string;
  at: string;
  kind: "checkin" | "payment" | "gym" | "new_gym";
  text: string;
}

export interface CockpitData {
  alerts: AlertItem[];
  pulse: PulseKpi[];
  timeline: TimelineEvent[];
}
