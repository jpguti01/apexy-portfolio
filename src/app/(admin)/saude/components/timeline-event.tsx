import { ApexyIconBadge, type ApexyIconTone } from "@/components/brand/apexy-icon-badge";
import { BadgeCheck, CircleDollarSign, Dumbbell, PlusCircle, type LucideIcon } from "lucide-react";
import type { TimelineEvent } from "../data/types";

const EVENT_ICON: Record<TimelineEvent["kind"], { icon: LucideIcon; tone: ApexyIconTone }> = {
  checkin: { icon: BadgeCheck, tone: "lime" },
  payment: { icon: CircleDollarSign, tone: "orange" },
  gym: { icon: Dumbbell, tone: "purple" },
  new_gym: { icon: PlusCircle, tone: "lime" },
};

export function TimelineEventItem({ event }: { event: TimelineEvent }) {
  const visual = EVENT_ICON[event.kind];

  return (
    <div className="flex items-start gap-3 py-2 text-sm">
      <ApexyIconBadge icon={visual.icon} tone={visual.tone} size="xs" />
      <span className="text-[var(--color-muted)]">{event.text}</span>
    </div>
  );
}
