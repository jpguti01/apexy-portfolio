import type { PortfolioRow } from "@/lib/doctor/portfolio";

interface Props {
  items: PortfolioRow[];
}

export function PortfolioGallery({ items }: Props) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((c) => (
          <article key={c.id} className="apex-card overflow-hidden">
            {c.before_url ? (
              <div className="grid grid-cols-2 gap-0.5">
                { }
                <img src={c.before_url} alt="antes" className="w-full h-48 object-cover" />
                { }
                <img src={c.after_url} alt="depois" className="w-full h-48 object-cover" />
              </div>
            ) : (

              <img src={c.after_url} alt={c.title} className="w-full h-48 object-cover" />
            )}
            <div className="p-3 space-y-1">
              <h3 className="text-sm font-semibold">{c.title}</h3>
              {c.duration_label && (
                <p className="text-[10px] text-text-muted uppercase tracking-wider">{c.duration_label}</p>
              )}
              {c.description && (
                <p className="text-xs text-text-muted line-clamp-3">{c.description}</p>
              )}
            </div>
          </article>
        ))}
      </div>
      <p className="text-[9px] text-text-muted/70 text-center">
        Imagens publicadas com consentimento expresso dos pacientes (LGPD art. 7º).
      </p>
    </div>
  );
}
