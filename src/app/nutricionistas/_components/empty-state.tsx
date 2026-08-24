import Link from "next/link";
import { SearchX } from "lucide-react";

interface Props {
  hasFilters: boolean;
  resetHref: string;
}

export function EmptyState({ hasFilters, resetHref }: Props) {
  return (
    <div className="text-center py-16 space-y-3">
      <SearchX size={48} className="text-text-muted mx-auto" aria-hidden />
      <p className="text-text-primary font-medium">
        {hasFilters ? "Nenhum profissional com esses filtros" : "Nenhum profissional listado ainda"}
      </p>
      {hasFilters && (
        <Link href={resetHref} className="inline-block text-sm text-brand-primary underline">
          Remover filtros
        </Link>
      )}
    </div>
  );
}
