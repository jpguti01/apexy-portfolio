import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Headphones, Zap, Utensils, Moon, Mic } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PersonaPicker } from "@/components/whisper/persona-picker";
import { VoiceTtsToggle } from "@/components/voice/voice-tts-toggle";
import { PERSONA_SLUGS, type PersonaSlug } from "@/lib/whisper/types";

interface WhisperProfileLite {
  whisper_enabled: boolean | null;
  whisper_persona_slug: string | null;
}

export const dynamic = "force-dynamic";

export default async function PreferenciasPage() {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect("/login");

  // Cast porque database.ts ainda não conhece whisper_* (cobertura via whisper-db helper)
  const { data: profileRaw } = await sb
    .from("profiles")
    .select("id, whisper_enabled, whisper_persona_slug")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profileRaw) redirect("/login");

  const profile = profileRaw as unknown as WhisperProfileLite & { id: string };
  const enabled = profile.whisper_enabled ?? false;
  const rawSlug = profile.whisper_persona_slug ?? "apex";
  const personaSlug: PersonaSlug = PERSONA_SLUGS.includes(rawSlug as PersonaSlug)
    ? (rawSlug as PersonaSlug)
    : "apex";

  return (
    <div className="min-h-screen bg-[var(--color-bg,#1a1a1f)]">
      {/* ─── Top nav minimalista ───────────────────────────────────────── */}
      <div className="container mx-auto max-w-4xl px-4 pt-6">
        <Link
          href="/conta"
          className="inline-flex items-center gap-2 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] transition"
        >
          <ArrowLeft className="h-4 w-4" />
          conta
        </Link>
      </div>

      {/* ─── Hero editorial ────────────────────────────────────────────── */}
      <header className="container mx-auto max-w-4xl px-4 pt-10 pb-12">
        <div className="space-y-6">
          {/* Eyebrow */}
          <div className="flex items-center gap-2">
            <span
              className="h-px w-8"
              style={{ background: "var(--color-primary)" }}
              aria-hidden="true"
            />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand-primary">
              Preferências · Apex Whisper
            </span>
          </div>

          {/* Title */}
          <h1
            className="font-syne text-[clamp(2.5rem,6vw,4.5rem)] font-medium text-[var(--color-text)] leading-[0.95]"
            style={{ letterSpacing: "-0.035em" }}
          >
            A voz<br />
            <span className="italic font-normal" style={{ color: "var(--color-primary)" }}>
              que treina com você.
            </span>
          </h1>

          {/* Subhead */}
          <p className="text-base text-[var(--color-muted)] leading-relaxed max-w-xl">
            Apex Whisper sussurra nos seus earbuds durante o treino —
            série atual, peso, descanso, PR detectado, resumo no fim.
            Escolha a persona que combina com o seu jeito de treinar.
          </p>

          {/* Status pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--color-border)] bg-[var(--material-card)]">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                background: enabled ? "var(--color-primary)" : "var(--color-faint)",
              }}
            />
            <span className="text-xs text-[var(--color-muted)]">
              {enabled ? "Ativado" : "Desativado"} · você usa{" "}
              <span className="text-[var(--color-text)] font-medium">
                {personaSlug}
              </span>
            </span>
          </div>
        </div>
      </header>

      {/* ─── Seção: Persona Picker ─────────────────────────────────────── */}
      <section className="container mx-auto max-w-4xl px-4 pb-10">
        <div className="flex items-end justify-between mb-5">
          <h2 className="font-syne text-2xl font-medium text-[var(--color-text)]">
            Escolha sua persona
          </h2>
          <Headphones className="h-5 w-5 text-[var(--color-faint)]" />
        </div>
        <PersonaPicker initialSlug={personaSlug} initialEnabled={enabled} />
      </section>

      {/* ─── Seção: Voice Mode TTS Toggle ──────────────────────────────── */}
      <section className="container mx-auto max-w-4xl px-4 pb-10">
        <div className="flex items-end justify-between mb-5">
          <div>
            <h2 className="font-syne text-2xl font-medium text-[var(--color-text)]">
              Voice Mode
            </h2>
            <p className="text-sm text-[var(--color-muted)] mt-1">
              Quando você fala com o Apex via microfone (FAB roxo no /hoje),
              a resposta pode ser narrada de volta.
            </p>
          </div>
          <Mic className="h-5 w-5 text-[var(--color-faint)] flex-shrink-0 mt-1" />
        </div>
        <VoiceTtsToggle />
      </section>

      {/* ─── Seção: Como ela se adapta (mode strategy explainer) ───────── */}
      <section className="container mx-auto max-w-4xl px-4 pb-20">
        <div className="mt-6 mb-5">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-faint)]">
            Como sua voz se adapta
          </span>
          <h2 className="font-syne text-2xl font-medium text-[var(--color-text)] mt-2">
            Mesmo coach, momentos diferentes.
          </h2>
          <p className="text-sm text-[var(--color-muted)] mt-2 max-w-xl">
            A persona escolhida muda o <em>tom</em> dependendo do que você tá fazendo.
            Treinar pede motivação. Comer pede leveza. Dormir pede calma.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <ModeCard
            icon={<Zap className="h-4 w-4" />}
            label="Treino"
            tone="Motivação · foco · intensidade"
            example="Bora, próxima série. Você manda."
            status="Disponível agora"
            available
          />
          <ModeCard
            icon={<Utensils className="h-4 w-4" />}
            label="Refeições"
            tone="Sutil · leve · divertido"
            example="Comeu há 25min. Glicose deve estar no pico."
            status="Foto e registro manual ativos"
            available
          />
          <ModeCard
            icon={<Moon className="h-4 w-4" />}
            label="Recovery"
            tone="Calmo · presente · suportivo"
            example="HRV tá baixo. Vamos sem peso hoje?"
            status="Check-in de sono ativo"
            available
          />
        </div>
      </section>
    </div>
  );
}

function ModeCard({
  icon,
  label,
  tone,
  example,
  status,
  available = false,
}: {
  icon: React.ReactNode;
  label: string;
  tone: string;
  example: string;
  status: string;
  available?: boolean;
}) {
  return (
    <div
      className="rounded-2xl border border-[var(--color-border)] bg-[var(--material-card)] p-5 space-y-3 transition hover:border-[var(--color-border-mid)]"
      style={{ opacity: available ? 1 : 0.6 }}
    >
      <div className="flex items-center gap-2">
        <span
          className="inline-flex h-7 w-7 items-center justify-center rounded-full"
          style={{
            background: available ? "rgba(var(--color-primary-rgb), 0.15)" : "rgba(255,255,255,0.04)",
            color: available ? "var(--color-primary)" : "var(--color-muted)",
          }}
        >
          {icon}
        </span>
        <span className="font-syne text-lg font-medium text-[var(--color-text)]">
          {label}
        </span>
      </div>
      <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--color-faint)]">
        {tone}
      </div>
      <blockquote className="text-[13px] italic text-[var(--color-muted)] leading-snug">
        &ldquo;{example}&rdquo;
      </blockquote>
      <div
        className="text-[10px] font-mono uppercase tracking-wider pt-1"
        style={{
          color: available ? "var(--color-primary)" : "var(--color-faint)",
        }}
      >
        {status}
      </div>
    </div>
  );
}
