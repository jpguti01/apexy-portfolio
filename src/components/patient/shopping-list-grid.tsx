export type ShoppingCategory = {
  category: string;
  items: Array<string | { name?: string; quantity?: string }>;
};

interface Props {
  list: ShoppingCategory[];
}

export function ShoppingListGrid({ list }: Props) {
  if (!list || list.length === 0) return null;

  return (
    <div>
      <p className="text-xs font-semibold text-text-muted uppercase tracking-widest mb-3">
        Lista de Compras
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {list.map((cat) => (
          <div
            key={cat.category}
            className="bg-surface border border-[var(--color-border)] rounded-card p-4"
          >
            <p className="text-xs font-bold text-text-primary uppercase tracking-wider mb-3">
              {cat.category}
            </p>
            <ul className="space-y-1.5">
              {cat.items.map((item, index) => {
                const label = typeof item === "string"
                  ? item
                  : [item.name, item.quantity].filter(Boolean).join(" - ");
                if (!label) return null;
                return (
                  <li key={`${cat.category}-${index}-${label}`} className="flex items-center gap-2 text-sm text-text-muted">
                    <span className="w-1 h-1 rounded-full bg-brand-primary-soft-50 flex-shrink-0" />
                    {label}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
