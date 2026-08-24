type Status = "active" | "past_due" | "canceled";

const LABELS: Record<Status, { label: string; classes: string }> = {
  active:   { label: "Ativo",     classes: "bg-brand-primary-soft-15 text-brand-primary" },
  past_due: { label: "Past due",  classes: "bg-amber-500/20 text-amber-400" },
  canceled: { label: "Cancelado", classes: "bg-red-500/20 text-red-400" },
};

export function SubscriptionStatusBadge({ status }: { status: Status }) {
  const { label, classes } = LABELS[status];
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs ${classes}`}>{label}</span>;
}
