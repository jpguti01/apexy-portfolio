interface Props {
  observations: string | null;
}

export function PostureCard({ observations }: Props) {
  if (!observations) return null;

  return (
    <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
      <p className="text-xs font-semibold text-text-muted uppercase tracking-widest mb-3">
        Observações do Médico
      </p>
      <p className="text-sm text-text-primary leading-relaxed">{observations}</p>
    </div>
  );
}
