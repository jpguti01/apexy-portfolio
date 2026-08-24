import Link from "next/link";
import { ArrowUpRight, CheckCircle2, CircleDashed, Compass, Search } from "lucide-react";
import {
  GROWTH_INTENTS,
  growthIntentUrl,
  growthStageLabel,
  type GrowthIntentStage,
} from "@/lib/seo/growth-cockpit";

const STAGE_STYLES: Record<GrowthIntentStage, string> = {
  active: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
  next: "border-brand-primary-soft-30 bg-brand-primary-soft-10 text-brand-primary",
  gap: "border-amber-400/30 bg-amber-400/10 text-amber-200",
};

export default function GrowthCockpitPage() {
  const active = GROWTH_INTENTS.filter((intent) => intent.stage === "active");
  const next = GROWTH_INTENTS.filter((intent) => intent.stage === "next");
  const gaps = GROWTH_INTENTS.filter((intent) => intent.stage === "gap");

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <header className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-primary-soft-30 bg-brand-primary-soft-10 px-3 py-1 text-xs font-semibold text-brand-primary">
          <Compass className="size-3.5" />
          Growth cockpit
        </div>
        <div className="max-w-3xl">
          <h1 className="font-syne text-3xl font-extrabold tracking-tight text-text-primary">
            SEO, mercado e aquisição orgânica
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-text-muted">
            Um mapa operacional das intenções que a Apexy já cobre, as próximas páginas que devem
            nascer e os gaps de crescimento que merecem produto, conteúdo ou dados melhores.
          </p>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard
          icon={<CheckCircle2 className="size-5" />}
          label="Publicado"
          value={String(active.length)}
          helper="Landings com URL, sitemap e hreflang."
        />
        <MetricCard
          icon={<Search className="size-5" />}
          label="Próximas intenções"
          value={String(next.length)}
          helper="Demandas com alto potencial orgânico."
        />
        <MetricCard
          icon={<CircleDashed className="size-5" />}
          label="Gaps estratégicos"
          value={String(gaps.length)}
          helper="Oportunidades que precisam de produto/conteúdo."
        />
      </section>

      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)]">
        <div className="border-b border-[var(--color-border)] px-5 py-4">
          <h2 className="font-syne text-xl font-bold text-text-primary">Mapa de intenções</h2>
          <p className="mt-1 text-xs text-text-muted">
            Use isso como backlog vivo de aquisição: cada linha deve virar página, melhoria de produto,
            conteúdo, UTM ou experimento.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="text-xs uppercase tracking-[0.14em] text-text-muted">
              <tr className="border-b border-[var(--color-border)]">
                <th className="px-5 py-3 font-semibold">Intenção</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Mercado</th>
                <th className="px-5 py-3 font-semibold">Busca</th>
                <th className="px-5 py-3 font-semibold">Próxima ação</th>
                <th className="px-5 py-3 font-semibold">URLs</th>
              </tr>
            </thead>
            <tbody>
              {GROWTH_INTENTS.map((intent) => {
                const brUrl = growthIntentUrl(intent, "br");
                const usUrl = growthIntentUrl(intent, "us");
                return (
                  <tr key={intent.id} className="border-b border-[var(--color-border)]/70 last:border-0">
                    <td className="px-5 py-4 align-top">
                      <p className="font-semibold text-text-primary">{intent.title}</p>
                      <p className="mt-1 text-xs text-text-muted">{intent.ownerHint}</p>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${STAGE_STYLES[intent.stage]}`}>
                        {growthStageLabel(intent.stage)}
                      </span>
                    </td>
                    <td className="px-5 py-4 align-top text-text-muted">{intent.primaryMarket}</td>
                    <td className="px-5 py-4 align-top">
                      <p className="max-w-xs text-text-primary">{intent.searchIntent}</p>
                      <p className="mt-2 max-w-xs text-xs text-text-muted">{intent.contentAngle}</p>
                    </td>
                    <td className="px-5 py-4 align-top text-text-muted">
                      <span className="block max-w-xs">{intent.nextAction}</span>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <div className="flex flex-col gap-2">
                        {brUrl && <RouteLink href={brUrl} label="BR" />}
                        {usUrl && <RouteLink href={usUrl} label="US" />}
                        {!brUrl && !usUrl && <span className="text-xs text-text-muted">Sem URL ainda</span>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  helper,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-5">
      <div className="mb-4 inline-flex size-10 items-center justify-center rounded-xl bg-brand-primary-soft-10 text-brand-primary">
        {icon}
      </div>
      <p className="text-xs uppercase tracking-[0.14em] text-text-muted">{label}</p>
      <p className="mt-2 font-syne text-4xl font-extrabold text-text-primary">{value}</p>
      <p className="mt-2 text-xs leading-relaxed text-text-muted">{helper}</p>
    </article>
  );
}

function RouteLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex w-fit items-center gap-1 rounded-full border border-[var(--color-border)] px-3 py-1.5 text-xs font-semibold text-text-primary transition hover:border-brand-primary-soft-30 hover:text-brand-primary"
    >
      {label}
      <ArrowUpRight className="size-3" />
    </Link>
  );
}

