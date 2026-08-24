"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import type { ApexMode } from "./mode-pill";

interface Props {
  mode: ApexMode | null;
  /** "idle" — orb respira; "thinking" — wave + pulse rápido; "saving" — pulse forte */
  status: "idle" | "thinking" | "saving";
  /** Count de conversas do user (mostrado no ticker). */
  conversationCount: number;
  /** Count de ações aprovadas hoje (mostrado no ticker). */
  actionsCount: number;
}

const MODE_RGB: Record<ApexMode, string> = {
  patient: "var(--color-primary-rgb)",
  lead: "245 158 11",
  cfo: "212 245 106",
  autofill: "168 85 247",
};

type PulseLocale = "pt-BR" | "en" | "es" | "fr" | "de" | "zh-CN";

const PULSE_COPY: Record<PulseLocale, {
  modes: Record<ApexMode, string>;
  status: Record<Props["status"], string>;
  conversations: (count: number) => string;
  actions: (count: number) => string;
  noActions: string;
  review: string;
  processing: string;
  applying: string;
}> = {
  "pt-BR": { modes: { patient: "Paciente", lead: "Lead", cfo: "Financeiro", autofill: "Autofill" }, status: { idle: "ouvindo", thinking: "pensando", saving: "salvando" }, conversations: (n) => `${n} ${n === 1 ? "conversa salva" : "conversas salvas"}`, actions: (n) => `${n} ${n === 1 ? "ação aprovada" : "ações aprovadas"} hoje`, noActions: "Nenhuma ação revisada hoje", review: "Toda mudança passa pela sua revisão", processing: "Apex processando contexto…", applying: "Aplicando alterações…" },
  en: { modes: { patient: "Patient", lead: "Lead", cfo: "Finance", autofill: "Autofill" }, status: { idle: "listening", thinking: "thinking", saving: "saving" }, conversations: (n) => `${n} saved ${n === 1 ? "conversation" : "conversations"}`, actions: (n) => `${n} approved ${n === 1 ? "action" : "actions"} today`, noActions: "No actions reviewed today", review: "Every change goes through your review", processing: "Apex is processing context…", applying: "Applying changes…" },
  es: { modes: { patient: "Paciente", lead: "Lead", cfo: "Finanzas", autofill: "Autorrelleno" }, status: { idle: "escuchando", thinking: "pensando", saving: "guardando" }, conversations: (n) => `${n} ${n === 1 ? "conversación guardada" : "conversaciones guardadas"}`, actions: (n) => `${n} ${n === 1 ? "acción aprobada" : "acciones aprobadas"} hoy`, noActions: "No hay acciones revisadas hoy", review: "Cada cambio pasa por tu revisión", processing: "Apex está procesando el contexto…", applying: "Aplicando cambios…" },
  fr: { modes: { patient: "Patient", lead: "Prospect", cfo: "Finance", autofill: "Saisie auto" }, status: { idle: "à l'écoute", thinking: "réflexion", saving: "enregistrement" }, conversations: (n) => `${n} ${n === 1 ? "conversation enregistrée" : "conversations enregistrées"}`, actions: (n) => `${n} ${n === 1 ? "action approuvée" : "actions approuvées"} aujourd'hui`, noActions: "Aucune action vérifiée aujourd'hui", review: "Chaque changement passe par votre validation", processing: "Apex traite le contexte…", applying: "Application des modifications…" },
  de: { modes: { patient: "Patient", lead: "Lead", cfo: "Finanzen", autofill: "Auto-Erfassung" }, status: { idle: "hört zu", thinking: "denkt nach", saving: "speichert" }, conversations: (n) => `${n} ${n === 1 ? "gespeicherte Unterhaltung" : "gespeicherte Unterhaltungen"}`, actions: (n) => `${n} ${n === 1 ? "genehmigte Aktion" : "genehmigte Aktionen"} heute`, noActions: "Heute keine Aktionen geprüft", review: "Jede Änderung wird von Ihnen geprüft", processing: "Apex verarbeitet den Kontext…", applying: "Änderungen werden angewendet…" },
  "zh-CN": { modes: { patient: "患者", lead: "潜在客户", cfo: "财务", autofill: "自动建档" }, status: { idle: "正在聆听", thinking: "正在思考", saving: "正在保存" }, conversations: (n) => `已保存 ${n} 个对话`, actions: (n) => `今天已批准 ${n} 项操作`, noActions: "今天尚未审核操作", review: "每项变更都需经过您的审核", processing: "Apex 正在处理上下文…", applying: "正在应用变更…" },
};

/**
 * ApexPulse — presença viva. Sempre indica que tem alguém (algo) acordado.
 *
 * - Orb central respira (scale 1 → 1.08 em 3s) quando idle
 * - Wave de barras anima quando status="thinking" (streaming/loading)
 * - Pulse forte + ring expandindo quando status="saving" (approval em curso)
 * - Ticker cicla 4 microstats a cada 5s pra dar sensação de "algo rolando"
 *
 * Sem custo de API — tudo client-side com CSS keyframes.
 */
export function ApexPulse({ mode, status, conversationCount, actionsCount }: Props) {
  const localeRaw = useLocale();
  const locale: PulseLocale = localeRaw in PULSE_COPY ? localeRaw as PulseLocale : "pt-BR";
  const copy = PULSE_COPY[locale];
  const rgb = mode ? MODE_RGB[mode] : "var(--color-primary-rgb)";
  const modeLabel = mode ? copy.modes[mode] : "Apex";

  // Hora local do user (sem fetch — usa Date no client, hidratado depois pra evitar mismatch SSR)
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }));
    };
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [locale]);

  // Ticker rotativo
  const tickerLines = useMemo(() => {
    return [
      copy.conversations(conversationCount),
      actionsCount > 0 ? copy.actions(actionsCount) : copy.noActions,
      copy.review,
      time ? `Apex online · ${time}` : "Apex online",
    ];
  }, [conversationCount, actionsCount, copy, time]);

  const [tickerIdx, setTickerIdx] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTickerIdx((i) => (i + 1) % tickerLines.length), 5_000);
    return () => clearInterval(id);
  }, [tickerLines.length]);

  const statusLabel = copy.status[status];

  return (
    <div
      className="relative inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full overflow-hidden"
      style={{
        background: `linear-gradient(90deg, rgb(${rgb} / 0.08), transparent 70%)`,
        border: `1px solid rgb(${rgb} / 0.2)`,
      }}
    >
      {/* Orb central — respira sempre, pulsa quando thinking/saving */}
      <span className="relative inline-flex items-center justify-center w-4 h-4 flex-shrink-0">
        {/* Ring expandindo (saving) */}
        {status === "saving" && (
          <span
            className="absolute inset-0 rounded-full apex-pulse-ring"
            style={{ background: `rgb(${rgb} / 0.45)` }}
          />
        )}
        {/* Outer halo (respira) */}
        <span
          className="absolute inset-0 rounded-full apex-pulse-halo"
          style={{
            background: `radial-gradient(circle, rgb(${rgb} / 0.55) 0%, transparent 70%)`,
            animationDuration: status === "thinking" ? "1.2s" : status === "saving" ? "0.8s" : "3s",
          }}
        />
        {/* Core dot */}
        <span
          className="relative w-1.5 h-1.5 rounded-full apex-pulse-core"
          style={{
            background: `rgb(${rgb})`,
            boxShadow: `0 0 8px rgb(${rgb} / 0.8)`,
            animationDuration: status === "thinking" ? "0.6s" : "1.6s",
          }}
        />
      </span>

      {/* Wave bars (thinking) — substitui o ticker quando IA tá streaming */}
      {status === "thinking" ? (
        <span className="inline-flex items-end gap-0.5 h-3.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className="w-0.5 rounded-full apex-pulse-wave"
              style={{
                background: `rgb(${rgb})`,
                animationDelay: `${i * 100}ms`,
              }}
            />
          ))}
        </span>
      ) : null}

      <span className="flex flex-col leading-tight min-w-0">
        <span className="flex items-center gap-1.5">
          <span
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: `rgb(${rgb})` }}
          >
            {modeLabel}
          </span>
          <span className="text-[9px] text-text-muted/70 lowercase tracking-wide">
            {statusLabel}
          </span>
        </span>
        {/* Ticker — só aparece quando idle, evita disputa visual com a wave */}
        {status === "idle" ? (
          <span
            key={tickerIdx}
            className="text-[10px] text-text-muted truncate apex-pulse-ticker"
            style={{ maxWidth: "240px" }}
          >
            {tickerLines[tickerIdx]}
          </span>
        ) : (
          <span className="text-[10px] text-text-muted/60 italic">
            {status === "thinking" ? copy.processing : copy.applying}
          </span>
        )}
      </span>

      <style jsx>{`
        @keyframes apex-pulse-halo-kf {
          0%, 100% { transform: scale(0.85); opacity: 0.5; }
          50% { transform: scale(1.15); opacity: 1; }
        }
        @keyframes apex-pulse-core-kf {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.4); opacity: 0.75; }
        }
        @keyframes apex-pulse-ring-kf {
          0% { transform: scale(0.5); opacity: 0.9; }
          100% { transform: scale(2.4); opacity: 0; }
        }
        @keyframes apex-pulse-wave-kf {
          0%, 100% { height: 30%; opacity: 0.5; }
          50% { height: 100%; opacity: 1; }
        }
        @keyframes apex-pulse-ticker-kf {
          0% { opacity: 0; transform: translateY(3px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        :global(.apex-pulse-halo) {
          animation: apex-pulse-halo-kf 3s ease-in-out infinite;
        }
        :global(.apex-pulse-core) {
          animation: apex-pulse-core-kf 1.6s ease-in-out infinite;
        }
        :global(.apex-pulse-ring) {
          animation: apex-pulse-ring-kf 1.2s ease-out infinite;
        }
        :global(.apex-pulse-wave) {
          animation: apex-pulse-wave-kf 0.9s ease-in-out infinite;
        }
        :global(.apex-pulse-ticker) {
          animation: apex-pulse-ticker-kf 0.4s ease-out;
        }
        @media (prefers-reduced-motion: reduce) {
          :global(.apex-pulse-halo),
          :global(.apex-pulse-core),
          :global(.apex-pulse-ring),
          :global(.apex-pulse-wave),
          :global(.apex-pulse-ticker) {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
