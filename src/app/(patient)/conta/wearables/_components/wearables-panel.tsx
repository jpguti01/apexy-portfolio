"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  BedDouble,
  CheckCircle2,
  Droplets,
  Dumbbell,
  HeartPulse,
  Info,
  Loader2,
  Moon,
  Plus,
  RefreshCw,
  Scale,
  ShieldCheck,
  Smartphone,
  Watch,
} from "lucide-react";
import {
  FEATURED_WEARABLE_PROVIDERS,
  WEARABLE_PROVIDERS,
  getWearableProvider,
  type WearableProviderCategory,
  type WearableProviderInfo,
  type WearableProviderStatus,
} from "@/lib/wearables/providers";

interface ConnectedDevice {
  source: string;
  last_sync: string;
  total_workouts: number;
  total_checkins: number;
}

interface Props {
  devices: ConnectedDevice[];
  junctionConfigured: boolean;
  hasJunctionUser: boolean;
}

type LinkTokenResponse = {
  link_token?: string;
  widget_url?: string;
  error?: string;
  message?: string;
  detail?: string;
};

const STATUS_LABEL: Record<WearableProviderStatus, string> = {
  live: "Conexao em nuvem",
  mobile_sdk: "App iOS/Android",
  beta: "Beta",
  planned: "Planejado",
  legacy: "Legado",
};

const STATUS_TONE: Record<WearableProviderStatus, string> = {
  live: "rgb(212 245 106)",
  mobile_sdk: "rgb(212 245 106)",
  beta: "rgb(245 158 11)",
  planned: "rgb(148 163 184)",
  legacy: "rgb(148 163 184)",
};

const CATEGORY_ICON: Record<WearableProviderCategory, typeof Activity> = {
  platform: Smartphone,
  watch: Watch,
  ring: Moon,
  training: Dumbbell,
  recovery: BedDouble,
  scale: Scale,
  glucose: Droplets,
  cardio: HeartPulse,
  nutrition: Activity,
  other: Activity,
};

function formatRelativeDate(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00`);
  const today = new Date();
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diff = Math.floor((todayMidnight.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diff <= 0) return "hoje";
  if (diff === 1) return "ontem";
  if (diff < 7) return `${diff} dias atras`;
  if (diff < 30) return `${Math.floor(diff / 7)} semanas atras`;
  return `${Math.floor(diff / 30)} meses atras`;
}

function providerColor(provider: WearableProviderInfo): string {
  if (provider.slug === "apple_health") return "rgb(244 63 94)";
  if (provider.slug === "health_connect") return "rgb(212 245 106)";
  if (provider.slug === "samsung_health") return "rgb(212 245 106)";
  if (provider.slug === "garmin") return "rgb(212 245 106)";
  if (provider.slug === "oura") return "rgb(168 85 247)";
  if (provider.slug === "whoop") return "rgb(245 158 11)";
  if (provider.slug === "fitbit") return "rgb(212 245 106)";
  if (provider.slug === "polar") return "rgb(239 68 68)";
  if (provider.slug === "withings") return "rgb(156 200 74)";
  if (provider.slug === "strava") return "rgb(249 115 22)";
  return "rgb(203 255 64)";
}

export function WearablesPanel({ devices, junctionConfigured, hasJunctionUser }: Props) {
  const [connecting, setConnecting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [linkUrl, setLinkUrl] = useState<string | null>(null);

  const connectedProviders = useMemo(
    () =>
      devices.map((device) => ({
        device,
        provider: getWearableProvider(device.source),
      })),
    [devices],
  );

  async function handleConnect() {
    setErr(null);
    setNotice(null);
    setLinkUrl(null);

    if (!junctionConfigured) {
      const demoUrl = `${window.location.origin}/conta/wearables?cloud_demo=1`;
      setLinkUrl(demoUrl);
      setNotice(
        "Ponte web de teste aberta. Use este modo para validar a jornada no navegador; em producao, a mesma acao usa a ponte cloud segura do Apexy Connect.",
      );
      const popup = window.open(demoUrl, "apexy_cloud_bridge_demo", "width=520,height=760,scrollbars=yes");
      if (!popup) {
        setErr("O navegador bloqueou o popup. Use o link manual abaixo para continuar.");
      }
      return;
    }

    setConnecting(true);
    try {
      const res = await fetch("/api/junction/link-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: "web",
          redirect_url: `${window.location.origin}/conta/wearables?connected=1`,
        }),
      });
      const data = (await res.json()) as LinkTokenResponse;
      const widgetUrl = data.widget_url ?? (
        data.link_token ? `https://link.tryvital.io/?token=${encodeURIComponent(data.link_token)}` : null
      );
      if (!res.ok || !widgetUrl) {
        setErr(data.message ?? data.detail ?? data.error ?? "Falha ao gerar link de conexao.");
        return;
      }

      setLinkUrl(widgetUrl);
      const popup = window.open(widgetUrl, "junction_link", "width=520,height=760,scrollbars=yes");
      if (!popup) {
        setErr("O navegador bloqueou o popup. Use o link manual abaixo para continuar.");
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setConnecting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section
        className="rounded-card border p-5"
        style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
              style={{
                background: junctionConfigured ? "rgb(203 255 64 / 0.12)" : "rgb(245 158 11 / 0.1)",
                color: junctionConfigured ? "rgb(203 255 64)" : "rgb(245 158 11)",
              }}
            >
              {junctionConfigured ? <ShieldCheck size={20} /> : <Info size={20} />}
            </div>
            <div>
              <h2 className="text-base font-semibold text-text-primary">
                {junctionConfigured ? "Apexy Connect + ponte cloud pronto" : "Apexy Connect ativo"}
              </h2>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-text-muted">
                {junctionConfigured
                  ? "Escolha seu aparelho no fluxo seguro. Depois disso, os dados entram no Apexy Connect e aparecem no app automaticamente."
                  : "A API propria ja aceita atividades, biometria, sono, financeiro e gestao. Para conectar por botao, use o app mobile ou habilite uma ponte cloud."}
              </p>
            </div>
          </div>

          <button
            onClick={handleConnect}
            disabled={connecting}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-input bg-brand-primary px-5 text-sm font-semibold text-on-primary transition-transform active:scale-[0.98] disabled:opacity-60 md:w-auto"
          >
            {connecting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Gerando link
              </>
            ) : (
              <>
                <Plus size={16} />
                Ativar vinculacao
              </>
            )}
          </button>
        </div>

        {err && (
          <div
            className="mt-4 flex items-start gap-2 rounded-md border p-3 text-[12px]"
            style={{ borderColor: "rgb(245 158 11 / 0.35)", background: "rgb(245 158 11 / 0.08)" }}
          >
            <AlertCircle size={14} className="mt-0.5 shrink-0 text-amber-400" />
            <span className="text-text-secondary">{err}</span>
          </div>
        )}

        {notice && (
          <div
            className="mt-4 flex items-start gap-2 rounded-md border p-3 text-[12px]"
            style={{ borderColor: "rgb(203 255 64 / 0.35)", background: "rgb(203 255 64 / 0.08)" }}
          >
            <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-brand-primary" />
            <span className="text-text-secondary">{notice}</span>
          </div>
        )}

        {linkUrl && (
          <p className="mt-3 text-[12px] text-text-muted">
            Se o popup nao abriu,{" "}
            <a href={linkUrl} target="_blank" rel="noopener noreferrer" className="text-brand-primary underline">
              abrir vinculacao manualmente
            </a>
            .
          </p>
        )}
      </section>

      {(connectedProviders.length > 0 || hasJunctionUser) && (
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-[10px] font-semibold uppercase tracking-widest text-text-muted/70">
              Conectados
            </h2>
            {hasJunctionUser && connectedProviders.length === 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] text-text-muted">
                <RefreshCw size={12} />
                Aguardando primeira sincronizacao
              </span>
            )}
          </div>

          {connectedProviders.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {connectedProviders.map(({ device, provider }) => {
                const Icon = CATEGORY_ICON[provider.category];
                const color = providerColor(provider);
                return (
                  <article
                    key={device.source}
                    className="rounded-card border p-4"
                    style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                        style={{ background: `${color}18`, color }}
                      >
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate text-sm font-semibold text-text-primary">{provider.label}</h3>
                          <CheckCircle2 size={13} className="text-brand-primary" />
                        </div>
                        <p className="mt-1 text-[11px] text-text-muted">
                          Ultima sync: <strong>{formatRelativeDate(device.last_sync)}</strong>
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-text-muted">
                          <span>{device.total_checkins} check-ins em 60 dias</span>
                          <span>{device.total_workouts} treinos detectados</span>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div
              className="rounded-card border p-4 text-sm text-text-muted"
              style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
            >
              Conta Apexy Connect criada. O primeiro dado costuma aparecer apos o provedor concluir a sincronizacao inicial.
            </div>
          )}
        </section>
      )}

      <section>
        <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-text-muted/70">
          Principais conexoes suportadas
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {FEATURED_WEARABLE_PROVIDERS.map((provider) => (
            <ProviderCard
              key={provider.slug}
              provider={provider}
              connected={devices.some((device) => getWearableProvider(device.source).slug === provider.slug)}
            />
          ))}
        </div>
      </section>

      <section
        className="rounded-card border p-5"
        style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
      >
        <h2 className="text-base font-semibold text-text-primary">Pronto para web, iOS e Android</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <FlowStep
            icon={Watch}
            title="Web"
            body="Abre o Apexy Connect Link em popup seguro para Garmin, Oura, Fitbit, WHOOP, Polar e outros provedores OAuth."
          />
          <FlowStep
            icon={Smartphone}
            title="iOS"
            body="O app mobile usa o mesmo link_token e HealthKit para Apple Watch e dados do Apple Health."
          />
          <FlowStep
            icon={Activity}
            title="Android"
            body="O app mobile usa Health Connect e Samsung Health para centralizar dados de relogios Android."
          />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-text-muted/70">
          Catalogo ampliado
        </h2>
        <div className="flex flex-wrap gap-2">
          {WEARABLE_PROVIDERS.filter((provider) => !provider.featured && provider.slug !== "wearable").map(
            (provider) => (
              <span
                key={provider.slug}
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] text-text-muted"
                style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: STATUS_TONE[provider.status] }}
                />
                {provider.label}
              </span>
            ),
          )}
          <span
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] text-text-muted"
            style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-brand-primary" />
            300+ dispositivos via app mobile, API e pontes cloud
          </span>
        </div>
      </section>
    </div>
  );
}

function ProviderCard({ provider, connected }: { provider: WearableProviderInfo; connected: boolean }) {
  const Icon = CATEGORY_ICON[provider.category];
  const color = providerColor(provider);
  return (
    <article
      className="rounded-card border p-4"
      style={{
        background: connected ? `${color}10` : "var(--color-bg2)",
        borderColor: connected ? `${color}55` : "var(--color-border)",
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: `${color}16`, color }}>
            <Icon size={17} />
          </div>
          <div>
            <h3 className="text-xs font-semibold leading-tight text-text-primary">{provider.label}</h3>
            <p className="mt-0.5 text-[10px] text-text-muted">{provider.vendor}</p>
          </div>
        </div>
        {connected && <CheckCircle2 size={14} className="shrink-0 text-brand-primary" />}
      </div>
      <p className="mt-3 text-[10px]" style={{ color: STATUS_TONE[provider.status] }}>
        {STATUS_LABEL[provider.status]}
      </p>
    </article>
  );
}

function FlowStep({ icon: Icon, title, body }: { icon: typeof Activity; title: string; body: string }) {
  return (
    <div className="rounded-md border p-3" style={{ borderColor: "var(--color-border)" }}>
      <Icon size={16} className="mb-2 text-brand-primary" />
      <h3 className="text-xs font-semibold text-text-primary">{title}</h3>
      <p className="mt-1 text-[11px] leading-relaxed text-text-muted">{body}</p>
    </div>
  );
}
