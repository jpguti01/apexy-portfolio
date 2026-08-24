export default function Loading() {
  return (
    <div className="fixed inset-0 bg-[#1a1a1f] flex items-center justify-center">
      <div className="w-12 h-12 rounded-full border-2 border-[var(--color-border)] border-t-brand-primary animate-spin" aria-label="Carregando histórico" />
    </div>
  );
}
