import { Trophy } from "lucide-react";

interface Props {
  size?: number;
}

export function PrBadge({ size = 11 }: Props) {
  return (
    <span
      className="inline-flex items-center gap-0.5 text-[10px] uppercase tracking-wider font-bold text-brand-primary bg-brand-primary-soft-15 border border-brand-primary-soft-30 rounded-full px-1.5 py-0.5"
      role="img"
      aria-label="Recorde pessoal — maior peso × reps desse exercício até hoje"
      title="Recorde pessoal"
    >
      <Trophy size={size - 2} aria-hidden="true" />
      PR
    </span>
  );
}
