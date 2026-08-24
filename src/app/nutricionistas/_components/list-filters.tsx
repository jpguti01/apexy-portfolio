"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Award, Check, ChevronDown, Filter, X } from "lucide-react";

const SPECIALTIES = [
  { value: "", label: "Todas" },
  { value: "nutricionista", label: "Nutricionista" },
  { value: "personal_trainer", label: "Personal Trainer" },
  { value: "medico", label: "Médico" },
  { value: "psicologo", label: "Psicólogo" },
  { value: "fisioterapeuta", label: "Fisioterapeuta" },
];

const MODES = [
  { value: "", label: "Todos" },
  { value: "online", label: "Online" },
  { value: "presencial", label: "Presencial" },
];

const INPUT_BASE =
  "text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-full px-4 py-2";

export function ListFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [advanced, setAdvanced] = useState(false);
  const [openSelect, setOpenSelect] = useState<"specialty" | "mode" | null>(null);

  const currentSpecialty = searchParams?.get("especialidade") ?? "";
  const currentCity = searchParams?.get("city") ?? "";
  const currentMode = searchParams?.get("mode") ?? "";
  const currentQ = searchParams?.get("q") ?? "";
  const currentPriceMax = searchParams?.get("priceMax") ?? "";
  const currentYearsMin = searchParams?.get("yearsMin") ?? "";
  const currentTopNutri = searchParams?.get("topNutri") === "1";

  const hasFilters = !!(
    currentSpecialty ||
    currentCity ||
    currentMode ||
    currentQ ||
    currentPriceMax ||
    currentYearsMin ||
    currentTopNutri
  );

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page"); // reset paginacao ao mudar filtro
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  const clearAll = () => router.push(pathname);

  return (
    <div className="space-y-3 mb-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        <input
          type="search"
          defaultValue={currentQ}
          placeholder="Nome ou abordagem"
          aria-label="Buscar por nome ou abordagem"
          onBlur={(e) => updateParam("q", e.currentTarget.value.trim())}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              updateParam("q", e.currentTarget.value.trim());
            }
          }}
          className={INPUT_BASE}
        />
        <FilterSelect
          label="Especialidade"
          value={currentSpecialty}
          options={SPECIALTIES}
          open={openSelect === "specialty"}
          onOpenChange={(open) => setOpenSelect(open ? "specialty" : null)}
          onChange={(value) => updateParam("especialidade", value)}
        />
        <FilterSelect
          label="Modalidade"
          value={currentMode}
          options={MODES}
          open={openSelect === "mode"}
          onOpenChange={(open) => setOpenSelect(open ? "mode" : null)}
          onChange={(value) => updateParam("mode", value)}
        />
      </div>

      <div className="flex items-center gap-2 text-xs flex-wrap">
        <button
          type="button"
          onClick={() => updateParam("topNutri", currentTopNutri ? "" : "1")}
          aria-pressed={currentTopNutri}
          className="inline-flex items-center gap-1 rounded-full px-3 py-1 border transition-colors"
          style={{
            background: currentTopNutri
              ? "linear-gradient(135deg, rgb(234 179 8 / 0.2), rgb(234 179 8 / 0.08))"
              : "var(--material-control)",
            borderColor: currentTopNutri ? "rgb(234 179 8 / 0.45)" : "var(--color-border)",
            color: currentTopNutri ? "rgb(234 179 8)" : "var(--color-muted)",
          }}
          title={currentTopNutri ? "Mostrar todos" : "Apenas profissionais Top Nutri"}
        >
          <Award size={11} strokeWidth={2.5} />
          {currentTopNutri ? "Top Nutri ativo" : "Apenas Top Nutri"}
        </button>
        <button
          type="button"
          onClick={() => setAdvanced((v) => !v)}
          className="text-text-muted hover:text-text-primary inline-flex items-center gap-1"
        >
          <Filter size={11} aria-hidden />
          {advanced ? "Ocultar filtros" : "Mais filtros"}
        </button>
        {hasFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="text-text-muted hover:text-red-400 inline-flex items-center gap-1"
          >
            <X size={11} aria-hidden /> Limpar
          </button>
        )}
      </div>

      {advanced && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2">
          <input
            type="text"
            defaultValue={currentCity}
            placeholder="Cidade"
            aria-label="Cidade"
            onBlur={(e) => updateParam("city", e.currentTarget.value.trim())}
            className={INPUT_BASE}
          />
          <input
            type="number"
            defaultValue={currentPriceMax}
            placeholder="Preço máximo (R$)"
            aria-label="Preço máximo da primeira consulta em reais"
            min={0}
            onBlur={(e) => updateParam("priceMax", e.currentTarget.value)}
            className={INPUT_BASE}
          />
          <input
            type="number"
            defaultValue={currentYearsMin}
            placeholder="Mín anos exp"
            aria-label="Mínimo de anos de experiência"
            min={0}
            max={60}
            onBlur={(e) => updateParam("yearsMin", e.currentTarget.value)}
            className={INPUT_BASE}
          />
        </div>
      )}
    </div>
  );
}

type FilterOption = {
  value: string;
  label: string;
};

function FilterSelect({
  label,
  value,
  options,
  open,
  onOpenChange,
  onChange,
}: {
  label: string;
  value: string;
  options: FilterOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (value: string) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const selected = options.find((option) => option.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onOpenChange(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onOpenChange(false);
    }

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
        className={`${INPUT_BASE} flex w-full items-center justify-between gap-3 text-left text-text-primary transition-colors hover:border-brand-primary/45`}
      >
        <span className="truncate">{selected.label}</span>
        <ChevronDown
          size={15}
          className={`shrink-0 text-text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-72 overflow-auto rounded-2xl border border-[var(--color-border-mid)] bg-[#08080a] p-1 shadow-[0_18px_55px_rgba(0,0,0,0.45)]"
        >
          {options.map((option) => {
            const active = option.value === value;
            return (
              <button
                key={option.value || "all"}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(option.value);
                  onOpenChange(false);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                  active
                    ? "bg-brand-primary text-black"
                    : "text-text-muted hover:bg-[var(--material-control)] hover:text-text-primary"
                }`}
              >
                <span>{option.label}</span>
                {active && <Check size={14} aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
