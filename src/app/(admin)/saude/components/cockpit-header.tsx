import type { PulseKpi } from "../data/types";

function greeting(now: Date): string {
  const hours = now.getHours();
  if (hours < 12) return "Bom dia";
  if (hours < 18) return "Boa tarde";
  return "Boa noite";
}

export function CockpitHeader({
  alertsCount,
  pulse,
}: {
  alertsCount: number;
  pulse: PulseKpi[];
}) {
  const now = new Date();
  const healthy = pulse.filter((p) => p.status === "healthy").length;
  const warning = pulse.filter((p) => p.status === "warning").length;
  const alert = pulse.filter((p) => p.status === "alert").length + alertsCount;

  return (
    <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
      <div>
        <h1 className="text-3xl md:text-4xl font-semibold">{greeting(now)}, João.</h1>
        <p className="text-[var(--color-muted)] text-sm mt-1">
          Termômetro do que está bem, do que precisa de atenção e do que está em alerta.
        </p>
      </div>
      <div className="flex gap-2 text-sm">
        <ThermometerPill color="alert" count={alert} label="alertas" />
        <ThermometerPill color="warning" count={warning} label="atenção" />
        <ThermometerPill color="healthy" count={healthy} label="saudáveis" />
      </div>
    </header>
  );
}

function ThermometerPill({ color, count, label }: { color: "alert" | "warning" | "healthy"; count: number; label: string }) {
  const cls =
    color === "alert"
      ? "bg-red-500/15 text-red-300 border-red-500/30"
      : color === "warning"
        ? "bg-yellow-500/15 text-yellow-300 border-yellow-500/30"
        : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium ${cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {count} {label}
    </span>
  );
}
