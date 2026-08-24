"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Menu, PanelRightClose, PanelRightOpen, Plus } from "lucide-react";
import { useLocale } from "next-intl";
import { ApexClinicoIcon } from "@/components/icons/apex-clinico-icon";
import { PromptLibrary } from "./apex/prompt-library";
import { ApexRail } from "./apex/apex-rail";
import { ModePill, type ApexMode } from "./apex/mode-pill";
import { entityTypeToApexMode, type ContextEntityType } from "./apex/rail-tools";
import { MessageContent } from "@/components/patient/apex/message-content";
import { ConversationSidebar, type ConversationEntityVisual } from "./apex/conversation-sidebar";
import { ApexPulse } from "./apex/apex-pulse";
import {
  createConversation,
  deriveTitle,
  loadStore,
  persistStore,
  type ApexEntityRef,
  type Conversation,
  type StoredMessage,
} from "@/lib/apex/conversations-store";
import { createTextDeltaBatcher } from "@/lib/apex/client-stream-batcher";

interface Patient { id: string; name: string; avatarUrl?: string | null }
interface Lead { id: string; name: string; avatarUrl?: string | null }
interface Payment { id: string; amount_brl: string; patient_name: string; patient_avatar_url?: string | null; status: string; age_days: number }

const EMPTY_LEADS: Lead[] = [];
const EMPTY_PAYMENTS: Payment[] = [];

type PendingAction = { id: string; tool: string; tool_label: string; input: Record<string, unknown>; summary: string };
type Checkpoint = unknown;

interface Message extends StoredMessage {
  pendingActions?: PendingAction[];
  checkpoint?: Checkpoint;
  checkpointSig?: string;
}

interface ApexChatProps {
  patients: Patient[];
  leads?: Lead[];
  payments?: Payment[];
  initialEntityRef?: ApexEntityRef;
  initialMode?: ApexMode;
}

type ChatLocale = "pt-BR" | "en" | "es" | "fr" | "de" | "zh-CN";

const CHAT_COPY: Record<ChatLocale, {
  openConversations: string;
  select: Record<"lead" | "patient" | "cfo" | "context", string>;
  newConversation: string;
  hidePanel: string;
  showPanel: string;
  listening: string;
  emptyLead: string;
  reviewedBeforeSave: string;
  reviewedActions: (count: number) => string;
  awaitingApproval: (count: number) => string;
  discard: string;
  saving: string;
  approveAndSave: string;
  reviewComplete: string;
  attachFile: string;
  placeholders: Record<"autofill" | "lead" | "cfo" | "patient", string>;
  send: string;
  sendHint: string;
  dailyLimit: string;
  upgrade: string;
  communicationError: string;
  applyError: string;
  streamEmpty: string;
  serverError: string;
  attachedFile: (name: string) => string;
  entityPrefixes: Record<"lead" | "payment", string>;
  noEntity: string;
  entityGroups: Record<"patients" | "leads" | "payments", string>;
  paymentAge: (days: number) => string;
  paymentStatuses: Record<string, string>;
}> = {
  "pt-BR": {
    openConversations: "Abrir conversas", select: { lead: "Selecionar lead...", patient: "Selecionar paciente...", cfo: "Selecionar pagamento...", context: "Selecionar contexto..." }, newConversation: "Nova conversa", hidePanel: "Esconder painel", showPanel: "Mostrar painel", listening: "Apex tá ouvindo.", emptyLead: "Cole dados do paciente ou escolha um atalho.", reviewedBeforeSave: "Toda ação é revisada antes de salvar.", reviewedActions: (n) => `Ações revisadas (${n})`, awaitingApproval: (n) => `Aguardando aprovação — ${n} ${n === 1 ? "ação proposta" : "ações propostas"}`, discard: "Descartar", saving: "Salvando...", approveAndSave: "Aprovar e salvar", reviewComplete: "Revisão concluída.", attachFile: "Anexar arquivo", placeholders: { autofill: "Cole texto bruto: WhatsApp, formulário, notas. Ou digite 'marcar consulta segunda 14h pra <Paciente>'...", lead: "Pergunte sobre o lead, peça um rascunho de mensagem ou qualificação...", cfo: "Pergunte sobre cobranças, rascunhe uma mensagem ou sugira uma ação...", patient: "Cole plano nutricional, treino, composição corporal — ou pergunte sobre o paciente..." }, send: "Enviar", sendHint: "Enter para enviar · Shift+Enter para nova linha", dailyLimit: "Limite diário atingido.", upgrade: "Fazer upgrade", communicationError: "Erro de comunicação com o Apex.", applyError: "Erro ao aplicar as ações.", streamEmpty: "O fluxo de resposta veio vazio.", serverError: "Erro do servidor.", attachedFile: (name) => `[Arquivo: ${name}]`, entityPrefixes: { lead: "Lead", payment: "Pagamento" }, noEntity: "Sem entidade · cole texto para criar", entityGroups: { patients: "Pacientes", leads: "Leads", payments: "Pagamentos" }, paymentAge: (d) => `${d}d atrás`, paymentStatuses: { pending: "Pendente", overdue: "Vencido", paid: "Pago", refunded: "Reembolsado" },
  },
  en: {
    openConversations: "Open conversations", select: { lead: "Select lead...", patient: "Select patient...", cfo: "Select payment...", context: "Select context..." }, newConversation: "New conversation", hidePanel: "Hide panel", showPanel: "Show panel", listening: "Apex is listening.", emptyLead: "Paste patient data or choose a shortcut.", reviewedBeforeSave: "Every action is reviewed before saving.", reviewedActions: (n) => `Reviewed actions (${n})`, awaitingApproval: (n) => `Awaiting approval — ${n} proposed ${n === 1 ? "action" : "actions"}`, discard: "Discard", saving: "Saving...", approveAndSave: "Approve and save", reviewComplete: "Review completed.", attachFile: "Attach file", placeholders: { autofill: "Paste raw text from WhatsApp, forms, or notes. Or type 'schedule an appointment Monday at 2pm for <Patient>'...", lead: "Ask about the lead, request a message draft, or qualify them...", cfo: "Ask about payments, draft a message, or suggest an action...", patient: "Paste a nutrition plan, workout, or body composition data — or ask about the patient..." }, send: "Send", sendHint: "Enter to send · Shift+Enter for a new line", dailyLimit: "Daily limit reached.", upgrade: "Upgrade", communicationError: "Could not communicate with Apex.", applyError: "Could not apply the actions.", streamEmpty: "The response stream was empty.", serverError: "Server error.", attachedFile: (name) => `[File: ${name}]`, entityPrefixes: { lead: "Lead", payment: "Payment" }, noEntity: "No entity · paste text to create one", entityGroups: { patients: "Patients", leads: "Leads", payments: "Payments" }, paymentAge: (d) => `${d}d ago`, paymentStatuses: { pending: "Pending", overdue: "Overdue", paid: "Paid", refunded: "Refunded" },
  },
  es: {
    openConversations: "Abrir conversaciones", select: { lead: "Seleccionar lead...", patient: "Seleccionar paciente...", cfo: "Seleccionar pago...", context: "Seleccionar contexto..." }, newConversation: "Nueva conversación", hidePanel: "Ocultar panel", showPanel: "Mostrar panel", listening: "Apex está escuchando.", emptyLead: "Pega los datos del paciente o elige un atajo.", reviewedBeforeSave: "Cada acción se revisa antes de guardarla.", reviewedActions: (n) => `Acciones revisadas (${n})`, awaitingApproval: (n) => `Pendiente de aprobación — ${n} ${n === 1 ? "acción propuesta" : "acciones propuestas"}`, discard: "Descartar", saving: "Guardando...", approveAndSave: "Aprobar y guardar", reviewComplete: "Revisión completada.", attachFile: "Adjuntar archivo", placeholders: { autofill: "Pega texto de WhatsApp, formularios o notas. O escribe 'programar consulta el lunes a las 14:00 para <Paciente>'...", lead: "Pregunta por el lead, pide un borrador de mensaje o califícalo...", cfo: "Pregunta por cobros, redacta un mensaje o sugiere una acción...", patient: "Pega un plan nutricional, entrenamiento o datos de composición corporal, o pregunta por el paciente..." }, send: "Enviar", sendHint: "Enter para enviar · Shift+Enter para una nueva línea", dailyLimit: "Se alcanzó el límite diario.", upgrade: "Mejorar plan", communicationError: "No se pudo comunicar con Apex.", applyError: "No se pudieron aplicar las acciones.", streamEmpty: "El flujo de respuesta llegó vacío.", serverError: "Error del servidor.", attachedFile: (name) => `[Archivo: ${name}]`, entityPrefixes: { lead: "Lead", payment: "Pago" }, noEntity: "Sin entidad · pega texto para crearla", entityGroups: { patients: "Pacientes", leads: "Leads", payments: "Pagos" }, paymentAge: (d) => `hace ${d}d`, paymentStatuses: { pending: "Pendiente", overdue: "Vencido", paid: "Pagado", refunded: "Reembolsado" },
  },
  fr: {
    openConversations: "Ouvrir les conversations", select: { lead: "Sélectionner un prospect...", patient: "Sélectionner un patient...", cfo: "Sélectionner un paiement...", context: "Sélectionner le contexte..." }, newConversation: "Nouvelle conversation", hidePanel: "Masquer le panneau", showPanel: "Afficher le panneau", listening: "Apex vous écoute.", emptyLead: "Collez les données du patient ou choisissez un raccourci.", reviewedBeforeSave: "Chaque action est vérifiée avant l'enregistrement.", reviewedActions: (n) => `Actions vérifiées (${n})`, awaitingApproval: (n) => `En attente d'approbation — ${n} ${n === 1 ? "action proposée" : "actions proposées"}`, discard: "Ignorer", saving: "Enregistrement...", approveAndSave: "Approuver et enregistrer", reviewComplete: "Vérification terminée.", attachFile: "Joindre un fichier", placeholders: { autofill: "Collez du texte depuis WhatsApp, un formulaire ou des notes. Ou saisissez « planifier une consultation lundi à 14 h pour <Patient> »...", lead: "Posez une question sur le prospect, demandez un brouillon de message ou qualifiez-le...", cfo: "Posez une question sur les paiements, rédigez un message ou suggérez une action...", patient: "Collez un plan nutritionnel, un entraînement ou des données de composition corporelle, ou posez une question sur le patient..." }, send: "Envoyer", sendHint: "Entrée pour envoyer · Maj+Entrée pour une nouvelle ligne", dailyLimit: "Limite quotidienne atteinte.", upgrade: "Changer de forfait", communicationError: "Impossible de communiquer avec Apex.", applyError: "Impossible d'appliquer les actions.", streamEmpty: "Le flux de réponse est vide.", serverError: "Erreur du serveur.", attachedFile: (name) => `[Fichier : ${name}]`, entityPrefixes: { lead: "Prospect", payment: "Paiement" }, noEntity: "Aucune entité · collez du texte pour en créer une", entityGroups: { patients: "Patients", leads: "Prospects", payments: "Paiements" }, paymentAge: (d) => `il y a ${d} j`, paymentStatuses: { pending: "En attente", overdue: "En retard", paid: "Payé", refunded: "Remboursé" },
  },
  de: {
    openConversations: "Unterhaltungen öffnen", select: { lead: "Lead auswählen...", patient: "Patient auswählen...", cfo: "Zahlung auswählen...", context: "Kontext auswählen..." }, newConversation: "Neue Unterhaltung", hidePanel: "Panel ausblenden", showPanel: "Panel anzeigen", listening: "Apex hört zu.", emptyLead: "Fügen Sie Patientendaten ein oder wählen Sie eine Schnellaktion.", reviewedBeforeSave: "Jede Aktion wird vor dem Speichern geprüft.", reviewedActions: (n) => `Geprüfte Aktionen (${n})`, awaitingApproval: (n) => `Wartet auf Genehmigung — ${n} ${n === 1 ? "vorgeschlagene Aktion" : "vorgeschlagene Aktionen"}`, discard: "Verwerfen", saving: "Speichern...", approveAndSave: "Genehmigen und speichern", reviewComplete: "Prüfung abgeschlossen.", attachFile: "Datei anhängen", placeholders: { autofill: "Fügen Sie Text aus WhatsApp, Formularen oder Notizen ein. Oder schreiben Sie: 'Termin Montag um 14 Uhr für <Patient> planen'...", lead: "Fragen Sie nach dem Lead, fordern Sie einen Nachrichtenentwurf an oder qualifizieren Sie ihn...", cfo: "Fragen Sie nach Zahlungen, erstellen Sie eine Nachricht oder schlagen Sie eine Aktion vor...", patient: "Fügen Sie Ernährungsplan, Training oder Körperdaten ein, oder fragen Sie nach dem Patienten..." }, send: "Senden", sendHint: "Enter zum Senden · Shift+Enter für eine neue Zeile", dailyLimit: "Tageslimit erreicht.", upgrade: "Tarif wechseln", communicationError: "Kommunikation mit Apex fehlgeschlagen.", applyError: "Aktionen konnten nicht angewendet werden.", streamEmpty: "Der Antwortstream war leer.", serverError: "Serverfehler.", attachedFile: (name) => `[Datei: ${name}]`, entityPrefixes: { lead: "Lead", payment: "Zahlung" }, noEntity: "Keine Entität · Text einfügen, um eine zu erstellen", entityGroups: { patients: "Patienten", leads: "Leads", payments: "Zahlungen" }, paymentAge: (d) => `vor ${d} T.`, paymentStatuses: { pending: "Ausstehend", overdue: "Überfällig", paid: "Bezahlt", refunded: "Erstattet" },
  },
  "zh-CN": {
    openConversations: "打开对话", select: { lead: "选择潜在客户...", patient: "选择患者...", cfo: "选择付款...", context: "选择上下文..." }, newConversation: "新对话", hidePanel: "隐藏面板", showPanel: "显示面板", listening: "Apex 正在聆听。", emptyLead: "粘贴患者数据或选择快捷方式。", reviewedBeforeSave: "每项操作都会在保存前审核。", reviewedActions: (n) => `已审核操作（${n}）`, awaitingApproval: (n) => `等待批准 — ${n} 项建议操作`, discard: "丢弃", saving: "正在保存...", approveAndSave: "批准并保存", reviewComplete: "审核完成。", attachFile: "附加文件", placeholders: { autofill: "粘贴 WhatsApp、表单或笔记文本，或输入“为<患者>安排周一 14:00 的咨询”...", lead: "询问潜在客户、请求消息草稿或进行资格评估...", cfo: "询问付款、起草消息或建议操作...", patient: "粘贴营养计划、训练或身体成分数据，或询问患者情况..." }, send: "发送", sendHint: "按 Enter 发送 · Shift+Enter 换行", dailyLimit: "已达到每日限额。", upgrade: "升级套餐", communicationError: "无法与 Apex 通信。", applyError: "无法应用操作。", streamEmpty: "响应流为空。", serverError: "服务器错误。", attachedFile: (name) => `[文件：${name}]`, entityPrefixes: { lead: "潜在客户", payment: "付款" }, noEntity: "未选择对象 · 粘贴文本即可创建", entityGroups: { patients: "患者", leads: "潜在客户", payments: "付款" }, paymentAge: (d) => `${d} 天前`, paymentStatuses: { pending: "待处理", overdue: "已逾期", paid: "已付款", refunded: "已退款" },
  },
};

export function ApexChat({
  patients,
  leads: leadsProp,
  payments: paymentsProp,
  initialEntityRef,
  initialMode,
}: ApexChatProps) {
  const leads = leadsProp ?? EMPTY_LEADS;
  const payments = paymentsProp ?? EMPTY_PAYMENTS;
  const localeRaw = useLocale();
  const locale: ChatLocale = localeRaw in CHAT_COPY ? localeRaw as ChatLocale : "pt-BR";
  const copy = CHAT_COPY[locale];
  // Multi-conversation state (source of truth)
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Ephemeral UI state
  const [input, setInput] = useState("");
  const [localizedPrompt, setLocalizedPrompt] = useState<{ display: string; internal: string } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [approving, setApproving] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [rightRailOpen, setRightRailOpen] = useState(true);

  // Pending actions e checkpoints só vivem na sessão atual (não persistem por LGPD)
  const [pendingByMessageKey, setPendingByMessageKey] = useState<Record<string, {
    pendingActions: PendingAction[];
    checkpoint: Checkpoint;
    checkpointSig?: string;
  }>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const entityVisuals = useMemo<Record<string, ConversationEntityVisual>>(() => {
    const map: Record<string, ConversationEntityVisual> = {};
    for (const patient of patients) {
      map[`patient:${patient.id}`] = {
        label: patient.name,
        avatarUrl: patient.avatarUrl ?? null,
      };
    }
    for (const lead of leads) {
      map[`lead:${lead.id}`] = {
        label: lead.name,
        avatarUrl: lead.avatarUrl ?? null,
      };
    }
    for (const payment of payments) {
      map[`payment:${payment.id}`] = {
        label: `R$ ${payment.amount_brl} · ${payment.patient_name}`,
        avatarUrl: payment.patient_avatar_url ?? null,
      };
    }
    return map;
  }, [patients, leads, payments]);

  // Helpers de lookup de label de entidade
  const entityLabel = useCallback(
    (ref: ApexEntityRef | null): string | null => {
      if (!ref) return null;
      if (ref.type === "patient") return patients.find((p) => p.id === ref.id)?.name ?? null;
      if (ref.type === "lead") return leads.find((l) => l.id === ref.id)?.name ?? null;
      if (ref.type === "payment") {
        const p = payments.find((x) => x.id === ref.id);
        return p ? `R$ ${p.amount_brl} · ${p.patient_name}` : null;
      }
      return null;
    },
    [patients, leads, payments],
  );

  // Hidratação inicial
  useEffect(() => {
    const store = loadStore();

    // URL param ganha — cria conversa nova com entityRef/mode da URL
    if (initialEntityRef || initialMode) {
      const conv = createConversation({
        mode: initialMode ?? (initialEntityRef ? entityTypeToApexMode(initialEntityRef.type as ContextEntityType) : null),
        entityRef: initialEntityRef ?? null,
        entityLabel: entityLabel(initialEntityRef ?? null),
      });
      const next = [conv, ...store.items];
      setConversations(next);
      setActiveId(conv.id);
      persistStore({ version: 2, activeId: conv.id, items: next });
      setHydrated(true);
      return;
    }

    setConversations(store.items);
    // Se activeId apontar pra conversa válida e não arquivada → usa
    const validActive = store.items.find((c) => c.id === store.activeId && !c.archived);
    if (validActive) {
      setActiveId(validActive.id);
    } else {
      const firstActive = store.items.find((c) => !c.archived);
      setActiveId(firstActive?.id ?? null);
    }
    setHydrated(true);
  }, [initialEntityRef, initialMode, entityLabel]);

  // Persistência — sempre que conversations ou activeId mudam
  useEffect(() => {
    if (!hydrated) return;
    persistStore({ version: 2, activeId, items: conversations });
  }, [conversations, activeId, hydrated]);

  // Active conversation derivada do array (single source of truth)
  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  );

  // Mensagens hidratadas com pending actions efêmeros
  const messages: Message[] = useMemo(() => {
    if (!activeConv) return [];
    return activeConv.messages.map((m, idx) => {
      const key = `${activeConv.id}:${idx}`;
      const pending = pendingByMessageKey[key];
      if (!pending) return m;
      return { ...m, ...pending };
    });
  }, [activeConv, pendingByMessageKey]);

  const entityRef = activeConv?.entityRef ?? null;
  const selectedMode = activeConv?.mode ?? null;

  // currentMode prioriza entidade (consistência); fallback pro modo selecionado
  const currentMode: ApexMode | null = entityRef
    ? entityTypeToApexMode(entityRef.type as ContextEntityType)
    : selectedMode;

  const selectedName = entityLabel(entityRef);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, approving]);

  // === Mutators de conversations ===

  function updateActiveConv(updater: (c: Conversation) => Conversation) {
    setConversations((prev) =>
      prev.map((c) => (c.id === activeId ? updater(c) : c)),
    );
  }

  function ensureActiveConv(): Conversation {
    if (activeConv) return activeConv;
    const conv = createConversation();
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
    return conv;
  }

  function startNewConversation() {
    const conv = createConversation();
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
    setInput("");
    setFile(null);
  }

  function selectConversation(id: string) {
    setActiveId(id);
  }

  function archiveConversation(id: string) {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, archived: true, updatedAt: Date.now() } : c)),
    );
    // Se arquivar a ativa, escolhe próxima ativa
    if (id === activeId) {
      const next = conversations.find((c) => c.id !== id && !c.archived);
      setActiveId(next?.id ?? null);
    }
  }

  function unarchiveConversation(id: string) {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, archived: false, updatedAt: Date.now() } : c)),
    );
  }

  function deleteConversation(id: string) {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (id === activeId) {
      const next = conversations.find((c) => c.id !== id && !c.archived);
      setActiveId(next?.id ?? null);
    }
    // Limpa pending efêmero dessa conversa
    setPendingByMessageKey((prev) => {
      const next: typeof prev = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!k.startsWith(`${id}:`)) next[k] = v;
      }
      return next;
    });
  }

  function renameConversation(id: string, title: string) {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title, updatedAt: Date.now() } : c)),
    );
  }

  function handleModeChange(mode: ApexMode) {
    const conv = ensureActiveConv();
    if (conv.messages.length > 0) {
      // Conversa com mensagens → cria nova pra evitar mistura de contexto
      const next = createConversation({ mode });
      setConversations((prev) => [next, ...prev]);
      setActiveId(next.id);
    } else {
      updateActiveConv((c) => ({
        ...c,
        mode,
        entityRef: null,
        entityLabel: null,
        updatedAt: Date.now(),
      }));
    }
  }

  function handleEntityChange(ref: ApexEntityRef | null) {
    ensureActiveConv();
    updateActiveConv((c) => ({
      ...c,
      entityRef: ref,
      entityLabel: entityLabel(ref),
      mode: ref ? entityTypeToApexMode(ref.type as ContextEntityType) : c.mode,
      updatedAt: Date.now(),
    }));
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  // === SSE consumer ===

  async function consumeStream(res: Response, callbacks: {
    onDelta: (text: string) => void;
    onReplace: (text: string) => void;
    onPending: (data: { response?: string; pending_actions?: PendingAction[]; checkpoint?: Checkpoint; checkpoint_sig?: string; actions_taken?: string[] }) => void;
    onDone: (data: { response?: string; actions_taken?: string[] }) => void;
    onError: (message: string) => void;
  }) {
    const contentType = res.headers.get("Content-Type") ?? "";

    if (!contentType.includes("text/event-stream")) {
      const data = await res.json().catch(() => ({} as Record<string, unknown>));
      if (res.status === 429 && (data as { error?: string }).error === "daily_limit") {
        const d = data as { message?: string; upgrade_url?: string };
        callbacks.onError(`${d.message ?? copy.dailyLimit}\n\n[${copy.upgrade} →](${d.upgrade_url ?? "/preferencias/plano"})`);
        return;
      }
      const errorMsg = (data as { error?: string }).error ?? `HTTP ${res.status}`;
      callbacks.onError(errorMsg);
      return;
    }

    if (!res.body) {
      callbacks.onError(copy.streamEmpty);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split("\n\n");
      buffer = events.pop() ?? "";

      for (const block of events) {
        const line = block.trim();
        if (!line.startsWith("data:")) continue;
        try {
          const evt = JSON.parse(line.slice(5).trim()) as { type: string; [k: string]: unknown };
          switch (evt.type) {
            case "delta":
              callbacks.onDelta(String(evt.text ?? ""));
              break;
            case "replace":
              callbacks.onReplace(String(evt.text ?? ""));
              break;
            case "pending":
              callbacks.onPending(evt as Parameters<typeof callbacks.onPending>[0]);
              break;
            case "done":
              callbacks.onDone(evt as Parameters<typeof callbacks.onDone>[0]);
              break;
            case "error":
              callbacks.onError(String(evt.message ?? copy.serverError));
              break;
          }
        } catch { /* event malformed — segue */ }
      }
    }
  }

  /** Atualiza in-place a última assistant message da conversa ativa. */
  function patchLastAssistant(updater: (m: StoredMessage) => StoredMessage) {
    const id = activeId;
    if (!id) return;
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        if (c.messages.length === 0) return c;
        const last = c.messages[c.messages.length - 1];
        if (last.role !== "assistant") return c;
        const updatedMessages = [...c.messages];
        updatedMessages[c.messages.length - 1] = updater(last);
        return { ...c, messages: updatedMessages, updatedAt: Date.now() };
      }),
    );
  }

  /** Atualiza pending efêmero da última assistant message. */
  function patchLastAssistantEphemeral(
    patch: { pendingActions?: PendingAction[]; checkpoint?: Checkpoint; checkpointSig?: string },
  ) {
    const id = activeId;
    if (!id) return;
    const conv = conversations.find((c) => c.id === id);
    if (!conv || conv.messages.length === 0) return;
    const lastIdx = conv.messages.length - 1;
    if (conv.messages[lastIdx].role !== "assistant") return;
    const key = `${id}:${lastIdx}`;
    setPendingByMessageKey((prev) => ({
      ...prev,
      [key]: {
        pendingActions: patch.pendingActions ?? prev[key]?.pendingActions ?? [],
        checkpoint: patch.checkpoint ?? prev[key]?.checkpoint,
        checkpointSig: patch.checkpointSig ?? prev[key]?.checkpointSig,
      },
    }));
  }

  async function handleSend(overrideText?: string, overrideRequestText?: string) {
    const text = (overrideText ?? input).trim();
    if (!text && !file) return;
    if (loading || approving) return;

    const conv = ensureActiveConv();
    const userMessage: StoredMessage = { role: "user", content: text || copy.attachedFile(file?.name ?? "") };
    const isFirstMessage = conv.messages.length === 0;

    // Empilha user + assistant placeholder
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== conv.id) return c;
        const newMessages = [...c.messages, userMessage, { role: "assistant" as const, content: "" }];
        return {
          ...c,
          messages: newMessages,
          title: isFirstMessage ? deriveTitle(newMessages) : c.title,
          updatedAt: Date.now(),
        };
      }),
    );
    const requestText = overrideRequestText ?? (
      !overrideText && localizedPrompt?.display.trim() === text ? localizedPrompt.internal : text
    );
    setInput("");
    setLocalizedPrompt(null);
    setLoading(true);

    const formData = new FormData();
    formData.append("message", requestText);
    if (entityRef) formData.append("entity_ref", JSON.stringify(entityRef));
    if (currentMode) formData.append("apex_mode", currentMode);
    formData.append("history", JSON.stringify(conv.messages.map((m) => ({ role: m.role, content: m.content }))));
    if (file) {
      formData.append("file", file);
      formData.append("file_name", file.name);
    }
    setFile(null);

    const deltas = createTextDeltaBatcher((chunk) =>
      patchLastAssistant((m) => ({ ...m, content: m.content + chunk })),
    );

    try {
      const res = await fetch("/api/apex", {
        method: "POST",
        headers: { "x-apex-route-locale": locale },
        body: formData,
      });
      await consumeStream(res, {
        onDelta: deltas.push,
        onReplace: (t) => {
          deltas.cancel();
          patchLastAssistant((m) => ({ ...m, content: t }));
        },
        onPending: (d) => {
          deltas.flush();
          patchLastAssistant((m) => ({
            ...m,
            content: d.response ?? m.content,
            actions: d.actions_taken ?? [],
          }));
          patchLastAssistantEphemeral({
            pendingActions: d.pending_actions,
            checkpoint: d.checkpoint,
            checkpointSig: d.checkpoint_sig,
          });
        },
        onDone: (d) => {
          deltas.flush();
          patchLastAssistant((m) => ({
            ...m,
            content: d.response ?? m.content,
            actions: d.actions_taken ?? [],
          }));
        },
        onError: (msg) => {
          deltas.cancel();
          patchLastAssistant((m) => ({ ...m, content: msg }));
        },
      });
    } catch {
      patchLastAssistant((m) => ({ ...m, content: copy.communicationError }));
    } finally {
      deltas.flush();
      setLoading(false);
    }
  }

  async function resolvePending(messageIndex: number, approvedIds: string[]) {
    const target = messages[messageIndex];
    const key = activeId ? `${activeId}:${messageIndex}` : null;
    const eph = key ? pendingByMessageKey[key] : null;
    if (!target || !eph?.pendingActions || !eph.checkpoint || approving) return;
    setApproving(true);

    // Marca card como revisado + adiciona placeholder pro próximo turno
    updateActiveConv((c) => {
      const updated = [...c.messages];
      if (updated[messageIndex]) {
        updated[messageIndex] = { ...updated[messageIndex], pendingResolved: true };
      }
      updated.push({ role: "assistant" as const, content: "" });
      return { ...c, messages: updated, updatedAt: Date.now() };
    });

    const deltas = createTextDeltaBatcher((chunk) =>
      patchLastAssistant((m) => ({ ...m, content: m.content + chunk })),
    );

    try {
      const res = await fetch("/api/apex", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-apex-route-locale": locale,
        },
        body: JSON.stringify({
          action: "execute_pending",
          approved_ids: approvedIds,
          checkpoint: eph.checkpoint,
          checkpoint_sig: eph.checkpointSig,
        }),
      });
      await consumeStream(res, {
        onDelta: deltas.push,
        onReplace: (t) => {
          deltas.cancel();
          patchLastAssistant((m) => ({ ...m, content: t }));
        },
        onPending: (d) => {
          deltas.flush();
          patchLastAssistant((m) => ({
            ...m,
            content: d.response ?? m.content,
            actions: d.actions_taken ?? [],
          }));
          patchLastAssistantEphemeral({
            pendingActions: d.pending_actions,
            checkpoint: d.checkpoint,
            checkpointSig: d.checkpoint_sig,
          });
        },
        onDone: (d) => {
          deltas.flush();
          patchLastAssistant((m) => ({
            ...m,
            content: d.response ?? m.content,
            actions: d.actions_taken ?? [],
          }));
        },
        onError: (msg) => {
          deltas.cancel();
          patchLastAssistant((m) => ({ ...m, content: msg }));
        },
      });
    } catch {
      patchLastAssistant((m) => ({ ...m, content: copy.applyError }));
    } finally {
      deltas.flush();
      setApproving(false);
    }
  }

  function approveAll(messageIndex: number) {
    const key = activeId ? `${activeId}:${messageIndex}` : null;
    const ids = (key ? pendingByMessageKey[key]?.pendingActions : undefined)?.map((a) => a.id) ?? [];
    resolvePending(messageIndex, ids);
  }
  function discardAll(messageIndex: number) {
    resolvePending(messageIndex, []);
  }

  const auditEntries = messages.flatMap((m, idx) =>
    (m.actions ?? []).map((label, j) => ({
      id: `${idx}-${j}`,
      label,
      at: new Date().toISOString(),
    })),
  );

  return (
    <div className="flex h-full min-h-0 bg-background relative">
      <ConversationSidebar
        conversations={conversations}
        entityVisuals={entityVisuals}
        activeId={activeId}
        onSelect={selectConversation}
        onNew={startNewConversation}
        onArchive={archiveConversation}
        onUnarchive={unarchiveConversation}
        onDelete={deleteConversation}
        onRename={renameConversation}
        mobileOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <div className="flex-shrink-0 flex items-center justify-between gap-3 px-4 lg:px-6 py-3 border-b border-[var(--color-border)]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={copy.openConversations}
              className="lg:hidden w-9 h-9 inline-flex items-center justify-center rounded-input border border-[var(--color-border)] text-text-muted hover:text-text-primary flex-shrink-0"
            >
              <Menu size={15} />
            </button>
            <ApexClinicoIcon size={16} className="text-brand-primary flex-shrink-0" />
            <div className="min-w-0 flex flex-col gap-1">
              <div className="flex items-center gap-2 flex-wrap">
                <ModePill
                  currentMode={currentMode}
                  patientCount={patients.length}
                  leadCount={leads.length}
                  paymentCount={payments.length}
                  onChange={handleModeChange}
                />
                <ApexPulse
                  mode={currentMode}
                  status={loading ? "thinking" : approving ? "saving" : "idle"}
                  conversationCount={conversations.filter((c) => !c.archived).length}
                  actionsCount={auditEntries.length}
                />
              </div>
              {entityRef && selectedName && (
                <p className="text-[11px] text-text-muted truncate">
                  {entityRef.type === "lead" ? `${copy.entityPrefixes.lead}: ${selectedName}` :
                   entityRef.type === "payment" ? `${copy.entityPrefixes.payment}: ${selectedName}` :
                   selectedName}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {currentMode === "autofill" ? (
              <span className="hidden sm:inline-flex items-center text-xs text-text-muted bg-surface border border-[var(--color-border)] rounded-input px-3 py-2 min-w-[200px] text-center">
                {copy.noEntity}
              </span>
            ) : (
              <select
                value={entityRef ? `${entityRef.type}:${entityRef.id}` : ""}
                onChange={(e) => {
                  const v = e.target.value;
                  if (!v) {
                    handleEntityChange(null);
                    return;
                  }
                  const sep = v.indexOf(":");
                  if (sep === -1) return;
                  const type = v.slice(0, sep) as ApexEntityRef["type"];
                  const id = v.slice(sep + 1);
                  if (type !== "patient" && type !== "lead" && type !== "payment") return;
                  handleEntityChange({ type, id });
                }}
                className="bg-surface border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-white/20 transition-colors min-w-[180px] max-w-[280px]"
              >
                <option value="">
                  {currentMode === "lead" ? copy.select.lead :
                   currentMode === "patient" ? copy.select.patient :
                   currentMode === "cfo" ? copy.select.cfo :
                   copy.select.context}
                </option>
                {currentMode === "patient" && patients.map((p) => (
                  <option key={`patient:${p.id}`} value={`patient:${p.id}`}>{p.name}</option>
                ))}
                {currentMode === "lead" && leads.map((l) => (
                  <option key={`lead:${l.id}`} value={`lead:${l.id}`}>{l.name}</option>
                ))}
                {currentMode === "cfo" && payments.map((p) => (
                  <option key={`payment:${p.id}`} value={`payment:${p.id}`}>
                    R$ {p.amount_brl} · {p.patient_name} · {copy.paymentStatuses[p.status] ?? p.status} · {copy.paymentAge(p.age_days)}
                  </option>
                ))}
                {currentMode === null && patients.length > 0 && (
                  <optgroup label={copy.entityGroups.patients}>
                    {patients.map((p) => <option key={`patient:${p.id}`} value={`patient:${p.id}`}>{p.name}</option>)}
                  </optgroup>
                )}
                {currentMode === null && leads.length > 0 && (
                  <optgroup label={copy.entityGroups.leads}>
                    {leads.map((l) => <option key={`lead:${l.id}`} value={`lead:${l.id}`}>{l.name}</option>)}
                  </optgroup>
                )}
                {currentMode === null && payments.length > 0 && (
                  <optgroup label={copy.entityGroups.payments}>
                    {payments.map((p) => (
                      <option key={`payment:${p.id}`} value={`payment:${p.id}`}>
                        R$ {p.amount_brl} · {p.patient_name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            )}

            <button
              type="button"
              onClick={startNewConversation}
              title={copy.newConversation}
              aria-label={copy.newConversation}
              className="w-9 h-9 inline-flex items-center justify-center rounded-input border border-[var(--color-border)] bg-surface text-text-muted hover:text-text-primary hover:border-[var(--color-border-mid)] transition-colors"
            >
              <Plus size={15} />
            </button>

            <button
              type="button"
              onClick={() => setRightRailOpen((v) => !v)}
              title={rightRailOpen ? copy.hidePanel : copy.showPanel}
              aria-label={rightRailOpen ? copy.hidePanel : copy.showPanel}
              className="hidden lg:inline-flex w-9 h-9 items-center justify-center rounded-input border border-[var(--color-border)] bg-surface text-text-muted hover:text-text-primary hover:border-[var(--color-border-mid)] transition-colors"
            >
              {rightRailOpen ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 lg:px-6 py-4 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center gap-5 pt-4 pb-4">
              <div className="relative flex items-center justify-center">
                {/* Aurora layers — 3 rings respirando em frequências diferentes */}
                <span
                  className="absolute w-24 h-24 rounded-full apex-empty-aurora-1"
                  style={{ background: "radial-gradient(circle, rgb(var(--color-primary-rgb) / 0.18) 0%, transparent 65%)" }}
                />
                <span
                  className="absolute w-16 h-16 rounded-full apex-empty-aurora-2"
                  style={{ background: "radial-gradient(circle, rgb(var(--color-primary-rgb) / 0.32) 0%, transparent 70%)" }}
                />
                <span
                  className="absolute w-10 h-10 rounded-full apex-empty-aurora-3"
                  style={{ background: "radial-gradient(circle, rgb(var(--color-primary-rgb) / 0.5) 0%, transparent 75%)" }}
                />
                <div className="relative w-12 h-12 rounded-full bg-brand-primary flex items-center justify-center shadow-[0_0_30px_-4px_rgb(var(--color-primary-rgb)/0.7)]">
                  <ApexClinicoIcon size={22} className="text-on-primary" />
                </div>
              </div>
              <div className="text-center max-w-md">
                <p className="text-sm text-text-primary font-medium">
                  {copy.listening}
                </p>
                <p className="text-xs text-text-muted mt-1">
                  {copy.emptyLead}
                  <span className="text-text-muted/70"> {copy.reviewedBeforeSave}</span>
                </p>
              </div>
              <PromptLibrary
                entityType={currentMode}
                onSelect={(displayBody, internalBody) => {
                  setInput(displayBody);
                  setLocalizedPrompt({ display: displayBody, internal: internalBody });
                  textareaRef.current?.focus();
                }}
              />
              <style jsx>{`
                @keyframes apex-empty-aurora-kf-1 {
                  0%, 100% { transform: scale(0.95); opacity: 0.7; }
                  50% { transform: scale(1.1); opacity: 1; }
                }
                @keyframes apex-empty-aurora-kf-2 {
                  0%, 100% { transform: scale(1.05); opacity: 0.9; }
                  50% { transform: scale(0.92); opacity: 0.6; }
                }
                @keyframes apex-empty-aurora-kf-3 {
                  0%, 100% { transform: scale(0.9); opacity: 0.8; }
                  50% { transform: scale(1.15); opacity: 1; }
                }
                :global(.apex-empty-aurora-1) { animation: apex-empty-aurora-kf-1 5s ease-in-out infinite; }
                :global(.apex-empty-aurora-2) { animation: apex-empty-aurora-kf-2 3.5s ease-in-out infinite; }
                :global(.apex-empty-aurora-3) { animation: apex-empty-aurora-kf-3 2.4s ease-in-out infinite; }
                @media (prefers-reduced-motion: reduce) {
                  :global(.apex-empty-aurora-1),
                  :global(.apex-empty-aurora-2),
                  :global(.apex-empty-aurora-3) { animation: none !important; }
                }
              `}</style>
            </div>
          )}

          {messages.map((msg, i) => {
            const hasPending = !!msg.pendingActions && msg.pendingActions.length > 0;
            const needsReview = hasPending && !msg.pendingResolved;
            return (
              <div key={i} className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"} gap-2`}>
                <div
                  className={`max-w-[75%] px-4 py-3 rounded-card text-sm leading-relaxed ${msg.role === "user" ? "bg-brand-primary whitespace-pre-wrap" : "bg-surface border border-[var(--color-border)] text-text-primary"}`}
                  style={msg.role === "user" ? { color: "#0a1400" } : undefined}
                >
                  {msg.role === "assistant" ? (
                    msg.content === "" ? (
                      <span className="inline-flex items-center gap-1.5">
                        {[0, 1, 2].map((dotIdx) => (
                          <span key={dotIdx} className="w-1.5 h-1.5 rounded-full bg-text-muted animate-bounce" style={{ animationDelay: `${dotIdx * 150}ms` }} />
                        ))}
                      </span>
                    ) : (
                      <MessageContent text={msg.content} />
                    )
                  ) : (
                    msg.content
                  )}
                </div>

                {msg.role === "assistant" && msg.actions && msg.actions.length > 0 && (
                  <div className="flex flex-wrap gap-2 max-w-[75%]">
                    {msg.actions.map((action, j) => (
                      <span key={j} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-brand-primary-soft-10 text-brand-primary border border-brand-primary-soft-20">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                        {action}
                      </span>
                    ))}
                  </div>
                )}

                {msg.role === "assistant" && hasPending && (
                  <div className="max-w-[85%] w-full bg-surface border border-[#F59E0B]/30 rounded-card overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#F59E0B]/10 border-b border-[#F59E0B]/20 flex items-center gap-2">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                      <p className="text-xs font-semibold text-[#F59E0B]">
                        {msg.pendingResolved ? copy.reviewedActions(msg.pendingActions!.length) : copy.awaitingApproval(msg.pendingActions!.length)}
                      </p>
                    </div>
                    <ul className="divide-y divide-[var(--color-hairline)]">
                      {msg.pendingActions!.map((a) => (
                        <li key={a.id} className="px-4 py-3">
                          <p className="text-xs font-medium text-text-primary">{a.tool_label}</p>
                          <p className="text-xs text-text-muted mt-0.5">{a.summary}</p>
                        </li>
                      ))}
                    </ul>
                    {needsReview && (
                      <div className="px-4 py-3 border-t border-[var(--color-border)] flex gap-2 bg-background/40">
                        <button onClick={() => discardAll(i)} disabled={approving} className="flex-1 text-xs text-text-muted border border-[var(--color-border)] rounded-input py-2 hover:bg-[var(--material-card)] transition-colors disabled:opacity-50">{copy.discard}</button>
                        <button onClick={() => approveAll(i)} disabled={approving} className="flex-1 text-xs font-medium bg-brand-primary text-on-primary rounded-input py-2 disabled:opacity-50 transition-opacity">
                          {approving ? copy.saving : copy.approveAndSave}
                        </button>
                      </div>
                    )}
                    {msg.pendingResolved && <div className="px-4 py-2 border-t border-[var(--color-border)] bg-background/40"><p className="text-[11px] text-text-muted">{copy.reviewComplete}</p></div>}
                  </div>
                )}
              </div>
            );
          })}

          <div ref={messagesEndRef} />
        </div>

        <div className="flex-shrink-0 px-4 lg:px-6 pb-6 pt-3 border-t border-[var(--color-border)]">
          {file && (
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-surface border border-[var(--color-border)] text-text-muted">{file.name}</span>
              <button onClick={() => setFile(null)} className="text-text-muted hover:text-danger transition-colors text-xs">✕</button>
            </div>
          )}
          <div className="flex gap-2 items-end">
            <button onClick={() => fileInputRef.current?.click()} className="flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-input bg-surface border border-[var(--color-border)] text-text-muted hover:text-text-primary transition-colors" title={copy.attachFile}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
            </button>
            <input ref={fileInputRef} type="file" accept=".pdf,.csv,.xlsx,.txt" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (localizedPrompt && e.target.value !== localizedPrompt.display) setLocalizedPrompt(null);
              }}
              onKeyDown={handleKeyDown}
              placeholder={
                currentMode === "autofill" ? copy.placeholders.autofill
                : currentMode === "lead" ? copy.placeholders.lead
                : currentMode === "cfo" ? copy.placeholders.cfo
                : copy.placeholders.patient
              }
              rows={3}
              disabled={approving}
              className="flex-1 bg-surface border border-[var(--color-border)] rounded-input px-4 py-3 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-white/20 transition-colors resize-none leading-relaxed disabled:opacity-50"
            />
            <button
              onClick={() => handleSend()}
              disabled={loading || approving || (!input.trim() && !file)}
              className={`relative flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-input bg-brand-primary text-on-primary disabled:opacity-40 transition-opacity ${
                (input.trim() || file) && !loading && !approving ? "apex-send-glow" : ""
              }`}
              title={copy.send}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
              <style jsx>{`
                @keyframes apex-send-glow-kf {
                  0%, 100% { box-shadow: 0 0 0 0 rgb(var(--color-primary-rgb) / 0.5); }
                  50% { box-shadow: 0 0 0 4px rgb(var(--color-primary-rgb) / 0); }
                }
                :global(.apex-send-glow) { animation: apex-send-glow-kf 1.6s ease-out infinite; }
                @media (prefers-reduced-motion: reduce) {
                  :global(.apex-send-glow) { animation: none !important; }
                }
              `}</style>
            </button>
          </div>
          <p className="text-[11px] text-text-muted mt-2">{copy.sendHint}</p>
        </div>
      </div>

      {rightRailOpen && (
        <ApexRail
          patientName={selectedName ?? undefined}
          audit={auditEntries}
          entityType={currentMode}
          onSelectPrompt={(displayBody, internalBody) => {
            setInput(displayBody);
            setLocalizedPrompt({ display: displayBody, internal: internalBody });
            textareaRef.current?.focus();
          }}
          onAutoSend={(displayBody, internalBody) => {
            setInput(displayBody);
            setLocalizedPrompt(null);
            handleSend(displayBody, internalBody);
          }}
        />
      )}
    </div>
  );
}
