interface Props {
  approach: string | null;
}

export function ApproachSection({ approach }: Props) {
  if (!approach || approach.trim().length === 0) return null;
  return (
    <section className="my-8" aria-labelledby="approach-heading">
      <h2 id="approach-heading" className="font-syne text-xl font-bold mb-4">Abordagem</h2>
      <div className="apex-card p-5">
        <p className="text-sm text-text-primary whitespace-pre-line leading-relaxed">{approach}</p>
      </div>
    </section>
  );
}
