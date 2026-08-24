/**
 * Store de conversações Apex (client-side, multi-conversa).
 *
 * Mantém uma lista de conversas + activeId em localStorage, permitindo
 * navegação tipo ChatGPT/Claude (histórico, arquivar, renomear, etc).
 *
 * Privacidade (LGPD): persiste apenas role/content/actions/pendingResolved.
 * checkpoint, checkpointSig e pendingActions (que carregam PHI bruto e
 * payload de approval) NUNCA são salvos — pending review é efêmero por aba.
 */

import type { ApexMode } from "@/components/doctor/apex/mode-pill";

export type ApexEntityRef = { type: "patient" | "lead" | "payment"; id: string };

export interface StoredMessage {
  role: "user" | "assistant";
  content: string;
  actions?: string[];
  pendingResolved?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  mode: ApexMode | null;
  entityRef: ApexEntityRef | null;
  entityLabel: string | null;
  messages: StoredMessage[];
  createdAt: number;
  updatedAt: number;
  archived: boolean;
}

interface StoreShape {
  version: 2;
  activeId: string | null;
  items: Conversation[];
}

const KEY = "apex-conversations-v2";
const LEGACY_KEY = "apex-clinico-conversation-v1";
const MAX_CONVERSATIONS = 100;

function emptyStore(): StoreShape {
  return { version: 2, activeId: null, items: [] };
}

function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `conv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function sanitizeMessages(raw: unknown): StoredMessage[] {
  if (!Array.isArray(raw)) return [];
  const out: StoredMessage[] = [];
  for (const m of raw) {
    if (!m || typeof m !== "object") continue;
    const role = (m as { role?: unknown }).role;
    const content = (m as { content?: unknown }).content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") continue;
    const actions = (m as { actions?: unknown }).actions;
    const pendingResolved = (m as { pendingResolved?: unknown }).pendingResolved;
    out.push({
      role,
      content,
      actions: Array.isArray(actions) ? (actions.filter((a) => typeof a === "string") as string[]) : undefined,
      pendingResolved: typeof pendingResolved === "boolean" ? pendingResolved : undefined,
    });
  }
  return out;
}

function migrateLegacy(): Conversation | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { messages?: unknown; entityRef?: unknown; selectedPatientId?: string };
    const messages = sanitizeMessages(data.messages);
    if (messages.length === 0) {
      localStorage.removeItem(LEGACY_KEY);
      return null;
    }
    let entityRef: ApexEntityRef | null = null;
    if (data.entityRef && typeof data.entityRef === "object") {
      const e = data.entityRef as { type?: unknown; id?: unknown };
      if ((e.type === "patient" || e.type === "lead" || e.type === "payment") && typeof e.id === "string") {
        entityRef = { type: e.type, id: e.id };
      }
    } else if (data.selectedPatientId) {
      entityRef = { type: "patient", id: data.selectedPatientId };
    }
    const now = Date.now();
    const conv: Conversation = {
      id: generateId(),
      title: deriveTitle(messages),
      mode: entityRef ? entityToMode(entityRef.type) : null,
      entityRef,
      entityLabel: null,
      messages,
      createdAt: now,
      updatedAt: now,
      archived: false,
    };
    localStorage.removeItem(LEGACY_KEY);
    return conv;
  } catch {
    return null;
  }
}

function entityToMode(type: ApexEntityRef["type"]): ApexMode {
  if (type === "patient") return "patient";
  if (type === "lead") return "lead";
  return "cfo";
}

export function deriveTitle(messages: StoredMessage[]): string {
  const firstUser = messages.find((m) => m.role === "user");
  if (!firstUser) return "Nova conversa";
  const raw = firstUser.content.trim().replace(/\s+/g, " ");
  if (raw.length === 0) return "Nova conversa";
  return raw.length > 60 ? `${raw.slice(0, 60)}…` : raw;
}

export function loadStore(): StoreShape {
  if (typeof window === "undefined") return emptyStore();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const legacy = migrateLegacy();
      if (legacy) {
        const store: StoreShape = { version: 2, activeId: legacy.id, items: [legacy] };
        persistStore(store);
        return store;
      }
      return emptyStore();
    }
    const parsed = JSON.parse(raw) as Partial<StoreShape> & { items?: unknown };
    if (parsed.version !== 2 || !Array.isArray(parsed.items)) return emptyStore();
    const items: Conversation[] = [];
    for (const item of parsed.items) {
      if (!item || typeof item !== "object") continue;
      const it = item as Partial<Conversation>;
      if (typeof it.id !== "string" || typeof it.title !== "string") continue;
      items.push({
        id: it.id,
        title: it.title,
        mode: (it.mode as ApexMode | null) ?? null,
        entityRef: (it.entityRef as ApexEntityRef | null) ?? null,
        entityLabel: typeof it.entityLabel === "string" ? it.entityLabel : null,
        messages: sanitizeMessages(it.messages),
        createdAt: typeof it.createdAt === "number" ? it.createdAt : Date.now(),
        updatedAt: typeof it.updatedAt === "number" ? it.updatedAt : Date.now(),
        archived: !!it.archived,
      });
    }
    return {
      version: 2,
      activeId: typeof parsed.activeId === "string" ? parsed.activeId : null,
      items,
    };
  } catch {
    return emptyStore();
  }
}

export function persistStore(store: StoreShape): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed: StoreShape = {
      ...store,
      items: store.items.slice(0, MAX_CONVERSATIONS),
    };
    localStorage.setItem(KEY, JSON.stringify(trimmed));
  } catch {
    // localStorage cheio ou indisponível — silencioso, é fallback de UX
  }
}

export function createConversation(
  partial?: Partial<Pick<Conversation, "mode" | "entityRef" | "entityLabel">>,
): Conversation {
  const now = Date.now();
  return {
    id: generateId(),
    title: "Nova conversa",
    mode: partial?.mode ?? null,
    entityRef: partial?.entityRef ?? null,
    entityLabel: partial?.entityLabel ?? null,
    messages: [],
    createdAt: now,
    updatedAt: now,
    archived: false,
  };
}

export type ConversationGroup = "today" | "yesterday" | "last7" | "last30" | "older";

export function groupOf(timestamp: number, now = Date.now()): ConversationGroup {
  const dayMs = 86_400_000;
  const startOfDay = (t: number) => {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  const todayStart = startOfDay(now);
  if (timestamp >= todayStart) return "today";
  if (timestamp >= todayStart - dayMs) return "yesterday";
  if (timestamp >= todayStart - 7 * dayMs) return "last7";
  if (timestamp >= todayStart - 30 * dayMs) return "last30";
  return "older";
}

export const GROUP_LABELS: Record<ConversationGroup, string> = {
  today: "Hoje",
  yesterday: "Ontem",
  last7: "Últimos 7 dias",
  last30: "Últimos 30 dias",
  older: "Mais antigas",
};
