"use client";

import { Activity, Brain, FileText, Image as ImageIcon, Zap, type LucideIcon } from "lucide-react";
import { useLocale } from "next-intl";
import { ApexyIconBadge, apexyIconToneFromRgb } from "@/components/brand/apexy-icon-badge";
import { getRailToolsForEntity, type EntityType } from "./rail-tools";

interface AuditEntry {
  id: string;
  label: string;
  at: string;
}

interface Props {
  patientName?: string;
  audit?: AuditEntry[];
  onSelectPrompt?: (displayBody: string, internalBody: string) => void;
  onAutoSend?: (displayBody: string, internalBody: string) => void;
  entityType?: EntityType;
}

interface ContextItem {
  icon: LucideIcon;
  label: string;
}

type RailLocale = "pt-BR" | "en" | "es" | "fr" | "de" | "zh-CN";

type RailCopy = {
  contextTitle: string;
  toolsTitle: string;
  auditTitle: string;
  selectContext: string;
  selectActions: string;
  approvedHere: string;
  selectPatient: string;
  directSend: string;
  now: string;
  minutesAgo: (n: number) => string;
  contextItems: [string, string, string, string, string];
  body: (label: string) => string;
};

const TOOL_LABELS: Record<string, readonly [string, string, string, string, string]> = {
  "atualizar-anamnese": ["Update medical history", "Actualizar anamnesis", "Mettre à jour l'anamnèse", "Anamnese aktualisieren", "更新病史"],
  "criar-plano-nutricional": ["Create nutrition plan", "Crear plan nutricional", "Créer un plan nutritionnel", "Ernährungsplan erstellen", "创建营养计划"],
  "criar-plano-treino": ["Create workout plan", "Crear plan de entrenamiento", "Créer un programme d'entraînement", "Trainingsplan erstellen", "创建训练计划"],
  "registrar-composicao": ["Record body composition", "Registrar composición corporal", "Enregistrer la composition corporelle", "Körperzusammensetzung erfassen", "记录身体成分"],
  "qualificar-lead": ["Qualify lead", "Calificar lead", "Qualifier le prospect", "Lead qualifizieren", "评估潜在客户"],
  "agendar-followup": ["Schedule follow-up", "Programar seguimiento", "Planifier une relance", "Follow-up planen", "安排跟进"],
  "draft-whatsapp": ["Draft WhatsApp message", "Borrador de mensaje de WhatsApp", "Brouillon de message WhatsApp", "WhatsApp-Nachricht entwerfen", "起草 WhatsApp 消息"],
  "enviar-whatsapp": ["Send WhatsApp after review", "Enviar WhatsApp tras revisar", "Envoyer sur WhatsApp après validation", "WhatsApp nach Prüfung senden", "审核后发送 WhatsApp"],
  "listar-leads": ["List my leads", "Listar mis leads", "Lister mes prospects", "Meine Leads anzeigen", "列出我的潜在客户"],
  "listar-pagamentos": ["List payments", "Listar pagos", "Lister les paiements", "Zahlungen anzeigen", "列出付款"],
  "resumo-receita": ["Revenue summary", "Resumen de ingresos", "Résumé des revenus", "Umsatzübersicht", "收入概览"],
  "draft-cobranca": ["Draft payment request", "Borrador de cobro", "Brouillon de relance", "Zahlungsaufforderung entwerfen", "起草催款消息"],
  "enviar-cobranca": ["Send payment request on WhatsApp", "Enviar cobro por WhatsApp", "Envoyer la relance sur WhatsApp", "Zahlungsaufforderung per WhatsApp senden", "通过 WhatsApp 发送催款"],
  "sugerir-refund": ["Suggest refund action", "Sugerir acción de reembolso", "Suggérer une action de remboursement", "Erstattungsaktion vorschlagen", "建议退款操作"],
  "criar-paciente-intake": ["Create patient from intake", "Crear paciente desde admisión", "Créer un patient depuis l'admission", "Patient aus Aufnahme erstellen", "根据建档信息创建患者"],
  "intake-rapido": ["Minimum intake", "Admisión mínima", "Admission minimale", "Minimale Aufnahme", "最简建档"],
  "criar-appointment-intake": ["Schedule from text", "Programar desde texto", "Planifier depuis un texte", "Termin aus Text planen", "根据文本安排咨询"],
};

const RAIL_COPY: Record<RailLocale, RailCopy> = {
  "pt-BR": {
    contextTitle: "Contexto carregado",
    toolsTitle: "Tools disponíveis",
    auditTitle: "Audit log · hoje",
    selectContext: "Selecione um paciente para carregar o contexto.",
    selectActions: "Selecione um paciente ou lead para habilitar as ações.",
    approvedHere: "Ações aprovadas aparecem aqui.",
    selectPatient: "Selecione um paciente primeiro",
    directSend: "Shift+clique envia direto",
    now: "agora",
    minutesAgo: (n) => `${n}min atrás`,
    contextItems: [
      "Anamnese (mais recente)",
      "Check-ins diários (últimos 30d)",
      "Histórico de planos",
      "Stream de wearables (Apexy Connect)",
      "Food logs (Apex Vision)",
    ],
    body: (label) => `Quero usar a ferramenta: ${label}. Use o contexto selecionado e confirme os dados antes de propor qualquer ação.`,
  },
  en: {
    contextTitle: "Loaded context",
    toolsTitle: "Available tools",
    auditTitle: "Audit log · today",
    selectContext: "Select a patient to load context.",
    selectActions: "Select a patient or lead to enable actions.",
    approvedHere: "Approved actions appear here.",
    selectPatient: "Select a patient first",
    directSend: "Shift+click sends immediately",
    now: "now",
    minutesAgo: (n) => `${n}min ago`,
    contextItems: [
      "Medical history (latest)",
      "Daily check-ins (last 30d)",
      "Plan history",
      "Wearables stream (Apexy Connect)",
      "Food logs (Apex Vision)",
    ],
    body: (label) => `I want to use: ${label}. Use the selected context and verify the data before proposing any action.`,
  },
  es: {
    contextTitle: "Contexto cargado",
    toolsTitle: "Herramientas disponibles",
    auditTitle: "Registro de auditoría · hoy",
    selectContext: "Selecciona un paciente para cargar el contexto.",
    selectActions: "Selecciona un paciente o lead para habilitar las acciones.",
    approvedHere: "Las acciones aprobadas aparecen aquí.",
    selectPatient: "Selecciona primero un paciente",
    directSend: "Shift+clic envía directamente",
    now: "ahora",
    minutesAgo: (n) => `hace ${n} min`,
    contextItems: [
      "Anamnesis (más reciente)",
      "Check-ins diarios (últimos 30 días)",
      "Historial de planes",
      "Flujo de wearables (Apexy Connect)",
      "Registros de alimentos (Apex Vision)",
    ],
    body: (label) => `Quiero usar la herramienta: ${label}. Usa el contexto seleccionado y verifica los datos antes de proponer cualquier acción.`,
  },
  fr: {
    contextTitle: "Contexte chargé",
    toolsTitle: "Outils disponibles",
    auditTitle: "Journal d'audit · aujourd'hui",
    selectContext: "Sélectionnez un patient pour charger le contexte.",
    selectActions: "Sélectionnez un patient ou prospect pour activer les actions.",
    approvedHere: "Les actions approuvées apparaissent ici.",
    selectPatient: "Sélectionnez d'abord un patient",
    directSend: "Maj+clic envoie immédiatement",
    now: "maintenant",
    minutesAgo: (n) => `il y a ${n} min`,
    contextItems: [
      "Anamnèse (la plus récente)",
      "Suivis quotidiens (30 derniers jours)",
      "Historique des plans",
      "Flux des objets connectés (Apexy Connect)",
      "Journal alimentaire (Apex Vision)",
    ],
    body: (label) => `Je souhaite utiliser : ${label}. Utilisez le contexte sélectionné et vérifiez les données avant de proposer une action.`,
  },
  de: {
    contextTitle: "Geladener Kontext",
    toolsTitle: "Verfügbare Tools",
    auditTitle: "Auditprotokoll · heute",
    selectContext: "Wählen Sie einen Patienten, um den Kontext zu laden.",
    selectActions: "Wählen Sie einen Patienten oder Lead, um Aktionen zu aktivieren.",
    approvedHere: "Genehmigte Aktionen erscheinen hier.",
    selectPatient: "Zuerst einen Patienten auswählen",
    directSend: "Shift+Klick sendet sofort",
    now: "jetzt",
    minutesAgo: (n) => `vor ${n} Min.`,
    contextItems: [
      "Anamnese (aktuell)",
      "Tägliche Check-ins (letzte 30 Tage)",
      "Planverlauf",
      "Wearables-Datenstrom (Apexy Connect)",
      "Ernährungsprotokolle (Apex Vision)",
    ],
    body: (label) => `Ich möchte dieses Tool verwenden: ${label}. Nutze den ausgewählten Kontext und prüfe die Daten, bevor du eine Aktion vorschlägst.`,
  },
  "zh-CN": {
    contextTitle: "已加载上下文",
    toolsTitle: "可用工具",
    auditTitle: "审计日志 · 今天",
    selectContext: "请选择患者以加载上下文。",
    selectActions: "请选择患者或潜在客户以启用操作。",
    approvedHere: "已批准的操作会显示在这里。",
    selectPatient: "请先选择患者",
    directSend: "Shift+点击可立即发送",
    now: "刚刚",
    minutesAgo: (n) => `${n} 分钟前`,
    contextItems: [
      "病史（最新）",
      "每日打卡（最近 30 天）",
      "计划历史",
      "Apexy Connect 可穿戴设备数据流",
      "饮食记录（Apex Vision）",
    ],
    body: (label) => `我想使用工具：${label}。请使用所选上下文，并在提出任何操作前核对数据。`,
  },
};

function resolveLocale(locale: string): RailLocale {
  return (locale in RAIL_COPY ? locale : "pt-BR") as RailLocale;
}

function timeAgo(iso: string, locale: RailLocale, copy: RailCopy): string {
  const ms = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return copy.now;
  if (minutes < 60) return copy.minutesAgo(minutes);
  return new Date(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
}

function RailSection({ title, icon: Icon, children }: { title: string; icon?: LucideIcon; children: React.ReactNode }) {
  return (
    <section className="px-5 py-4 border-b border-[var(--color-border)] last:border-b-0">
      <div className="flex items-center gap-1.5 mb-3">
        <span className="text-text-muted">—</span>
        <p className="label-uppercase font-syne text-[10px] font-bold tracking-[0.14em] text-text-muted">
          {title}
        </p>
        {Icon && <Icon size={11} className="text-text-muted/60 ml-auto" />}
      </div>
      {children}
    </section>
  );
}

export function ApexRail({ patientName, audit = [], onSelectPrompt, onAutoSend, entityType }: Props) {
  const locale = resolveLocale(useLocale());
  const copy = RAIL_COPY[locale];
  const labelIndex = locale === "en" ? 0 : locale === "es" ? 1 : locale === "fr" ? 2 : locale === "de" ? 3 : 4;
  const railTools = getRailToolsForEntity(entityType ?? null);
  const contextItems: ContextItem[] = patientName
    ? [
        { icon: FileText, label: copy.contextItems[0] },
        { icon: Activity, label: copy.contextItems[1] },
        { icon: Brain, label: copy.contextItems[2] },
        { icon: Zap, label: copy.contextItems[3] },
        { icon: ImageIcon, label: copy.contextItems[4] },
      ]
    : [];

  return (
    <aside className="hidden lg:flex w-72 flex-col flex-shrink-0 bg-surface border-l border-[var(--color-border)] overflow-y-auto">
      <RailSection title={copy.contextTitle}>
        {patientName ? (
          <ul className="space-y-2">
            {contextItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.label} className="flex items-center gap-2 text-xs text-text-muted">
                  <ApexyIconBadge icon={Icon} tone="slate" size="xs" className="rounded-[8px]" iconClassName="drop-shadow-none" />
                  <span className="truncate">{item.label}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-xs text-text-muted/60 italic">{copy.selectContext}</p>
        )}
      </RailSection>

      <RailSection title={copy.toolsTitle}>
        {railTools.length === 0 ? (
          <p className="text-xs text-text-muted/60 italic">{copy.selectActions}</p>
        ) : (
          <ul className="space-y-1">
            {railTools.map((tool) => {
              const Icon = tool.icon;
              const disabled = tool.requiresPatient && !patientName;
              const label = locale === "pt-BR" ? tool.label : TOOL_LABELS[tool.id]?.[labelIndex] ?? tool.label;
              const displayBody = locale === "pt-BR" ? tool.body : copy.body(label);
              const tooltip = disabled
                ? copy.selectPatient
                : `${displayBody.split("\n")[0]}\n\nShift · ${copy.directSend}`;

              return (
                <li key={tool.id}>
                  <button
                    type="button"
                    disabled={disabled}
                    title={tooltip}
                    onClick={(event) => {
                      if (disabled) return;
                      if (event.shiftKey) onAutoSend?.(displayBody, tool.body);
                      else onSelectPrompt?.(displayBody, tool.body);
                    }}
                    className="group w-full flex items-center gap-2 px-2 py-1.5 rounded-input border border-transparent hover:bg-[var(--material-card)] hover:border-[var(--color-border)] active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:border-transparent text-left"
                  >
                    <ApexyIconBadge
                      icon={Icon}
                      rgb={tool.rgb}
                      tone={apexyIconToneFromRgb(tool.rgb)}
                      size="xs"
                      className="rounded-[8px] group-hover:scale-105"
                      iconClassName="drop-shadow-none"
                    />
                    <span className="text-xs text-text-primary truncate">{label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {railTools.length > 0 && !patientName && (
          <p className="mt-3 text-[11px] text-text-muted text-center leading-snug">
            {copy.selectActions}
          </p>
        )}
      </RailSection>

      <RailSection title={copy.auditTitle}>
        {audit.length === 0 ? (
          <p className="text-xs text-text-muted/60 italic">{copy.approvedHere}</p>
        ) : (
          <ul className="space-y-2">
            {audit.slice(0, 8).map((entry) => (
              <li key={entry.id} className="flex items-baseline gap-2 text-xs">
                <span className="font-mono text-[10px] text-text-muted/70 flex-shrink-0">
                  {timeAgo(entry.at, locale, copy)}
                </span>
                <span className="text-text-primary truncate">{entry.label}</span>
              </li>
            ))}
          </ul>
        )}
      </RailSection>
    </aside>
  );
}
