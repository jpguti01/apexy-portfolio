"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Archive,
  ArchiveRestore,
  Trash2,
  Pencil,
  X,
  MessageSquare,
  ChevronDown,
  ChevronRight,
  User,
  Target,
  DollarSign,
  FileText,
  type LucideIcon,
} from "lucide-react";
import { useLocale } from "next-intl";
import { ApexClinicoIcon } from "@/components/icons/apex-clinico-icon";
import {
  groupOf,
  type Conversation,
  type ConversationGroup,
} from "@/lib/apex/conversations-store";
import type { ApexMode } from "./mode-pill";

interface Props {
  conversations: Conversation[];
  entityVisuals?: Record<string, ConversationEntityVisual>;
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onArchive: (id: string) => void;
  onUnarchive: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
  /** Mobile: fecha o overlay quando seleciona. */
  onCloseMobile?: () => void;
  /** Mobile: render como overlay ao invés de coluna. */
  mobileOpen?: boolean;
}

export type ConversationEntityVisual = {
  label: string;
  avatarUrl?: string | null;
};

const MODE_META: Record<ApexMode, { rgb: string; Icon: LucideIcon }> = {
  patient: { rgb: "var(--color-primary-rgb)", Icon: User },
  lead: { rgb: "245 158 11", Icon: Target },
  cfo: { rgb: "212 245 106", Icon: DollarSign },
  autofill: { rgb: "168 85 247", Icon: FileText },
};

type SidebarLocale = "pt-BR" | "en" | "es" | "fr" | "de" | "zh-CN";

type SidebarCopy = {
  closeMenu: string;
  newConversation: string;
  close: string;
  search: string;
  emptyTitle: string;
  emptyDetail: string;
  noResults: string;
  groups: Record<ConversationGroup, string>;
  archived: (count: number) => string;
  deleteConfirm: (title: string) => string;
  localHistory: string;
  approvedAudit: string;
  modes: Record<ApexMode, string>;
  rename: string;
  unarchive: string;
  archive: string;
  delete: string;
};

const SIDEBAR_COPY: Record<SidebarLocale, SidebarCopy> = {
  "pt-BR": { closeMenu: "Fechar menu", newConversation: "Nova conversa", close: "Fechar", search: "Buscar conversa...", emptyTitle: "Suas conversas aparecem aqui.", emptyDetail: "Toda ação no Apex fica registrada.", noResults: "Nenhuma conversa encontrada.", groups: { today: "Hoje", yesterday: "Ontem", last7: "Últimos 7 dias", last30: "Últimos 30 dias", older: "Mais antigos" }, archived: (n) => `Arquivadas (${n})`, deleteConfirm: (title) => `Apagar "${title}"? Essa ação não pode ser desfeita.`, localHistory: "Histórico local · criptografado por sessão.", approvedAudit: "Toda ação aprovada vai pro", modes: { patient: "Paciente", lead: "Lead", cfo: "Financeiro", autofill: "Autofill" }, rename: "Renomear", unarchive: "Desarquivar", archive: "Arquivar", delete: "Apagar" },
  en: { closeMenu: "Close menu", newConversation: "New conversation", close: "Close", search: "Search conversations...", emptyTitle: "Your conversations appear here.", emptyDetail: "Every Apex action is recorded.", noResults: "No conversations found.", groups: { today: "Today", yesterday: "Yesterday", last7: "Last 7 days", last30: "Last 30 days", older: "Older" }, archived: (n) => `Archived (${n})`, deleteConfirm: (title) => `Delete "${title}"? This action cannot be undone.`, localHistory: "Local history · encrypted per session.", approvedAudit: "Every approved action is sent to", modes: { patient: "Patient", lead: "Lead", cfo: "Finance", autofill: "Autofill" }, rename: "Rename", unarchive: "Unarchive", archive: "Archive", delete: "Delete" },
  es: { closeMenu: "Cerrar menú", newConversation: "Nueva conversación", close: "Cerrar", search: "Buscar conversaciones...", emptyTitle: "Tus conversaciones aparecen aquí.", emptyDetail: "Cada acción de Apex queda registrada.", noResults: "No se encontraron conversaciones.", groups: { today: "Hoy", yesterday: "Ayer", last7: "Últimos 7 días", last30: "Últimos 30 días", older: "Más antiguos" }, archived: (n) => `Archivadas (${n})`, deleteConfirm: (title) => `¿Eliminar "${title}"? Esta acción no se puede deshacer.`, localHistory: "Historial local · cifrado por sesión.", approvedAudit: "Cada acción aprobada se envía a", modes: { patient: "Paciente", lead: "Lead", cfo: "Finanzas", autofill: "Autorrelleno" }, rename: "Renombrar", unarchive: "Desarchivar", archive: "Archivar", delete: "Eliminar" },
  fr: { closeMenu: "Fermer le menu", newConversation: "Nouvelle conversation", close: "Fermer", search: "Rechercher des conversations...", emptyTitle: "Vos conversations apparaissent ici.", emptyDetail: "Chaque action Apex est enregistrée.", noResults: "Aucune conversation trouvée.", groups: { today: "Aujourd'hui", yesterday: "Hier", last7: "7 derniers jours", last30: "30 derniers jours", older: "Plus anciens" }, archived: (n) => `Archivées (${n})`, deleteConfirm: (title) => `Supprimer « ${title} » ? Cette action est irréversible.`, localHistory: "Historique local · chiffré par session.", approvedAudit: "Chaque action approuvée est envoyée vers", modes: { patient: "Patient", lead: "Prospect", cfo: "Finance", autofill: "Saisie auto" }, rename: "Renommer", unarchive: "Désarchiver", archive: "Archiver", delete: "Supprimer" },
  de: { closeMenu: "Menü schließen", newConversation: "Neue Unterhaltung", close: "Schließen", search: "Unterhaltungen suchen...", emptyTitle: "Ihre Unterhaltungen erscheinen hier.", emptyDetail: "Jede Apex-Aktion wird protokolliert.", noResults: "Keine Unterhaltungen gefunden.", groups: { today: "Heute", yesterday: "Gestern", last7: "Letzte 7 Tage", last30: "Letzte 30 Tage", older: "Älter" }, archived: (n) => `Archiviert (${n})`, deleteConfirm: (title) => `"${title}" löschen? Diese Aktion kann nicht rückgängig gemacht werden.`, localHistory: "Lokaler Verlauf · pro Sitzung verschlüsselt.", approvedAudit: "Jede genehmigte Aktion wird gesendet an", modes: { patient: "Patient", lead: "Lead", cfo: "Finanzen", autofill: "Auto-Erfassung" }, rename: "Umbenennen", unarchive: "Archivierung aufheben", archive: "Archivieren", delete: "Löschen" },
  "zh-CN": { closeMenu: "关闭菜单", newConversation: "新对话", close: "关闭", search: "搜索对话...", emptyTitle: "您的对话会显示在这里。", emptyDetail: "每项 Apex 操作都会被记录。", noResults: "未找到对话。", groups: { today: "今天", yesterday: "昨天", last7: "最近 7 天", last30: "最近 30 天", older: "更早" }, archived: (n) => `已归档（${n}）`, deleteConfirm: (title) => `删除“${title}”？此操作无法撤销。`, localHistory: "本地历史 · 按会话加密。", approvedAudit: "每项已批准操作都会发送到", modes: { patient: "患者", lead: "潜在客户", cfo: "财务", autofill: "自动建档" }, rename: "重命名", unarchive: "取消归档", archive: "归档", delete: "删除" },
};

export function ConversationSidebar({
  conversations,
  entityVisuals = {},
  activeId,
  onSelect,
  onNew,
  onArchive,
  onUnarchive,
  onDelete,
  onRename,
  onCloseMobile,
  mobileOpen = false,
}: Props) {
  const localeRaw = useLocale();
  const locale: SidebarLocale = localeRaw in SIDEBAR_COPY ? localeRaw as SidebarLocale : "pt-BR";
  const copy = SIDEBAR_COPY[locale];
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState("");
  const [archivedOpen, setArchivedOpen] = useState(false);

  const { active, archived, grouped } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? conversations.filter(
          (c) => {
            const visual = resolveConversationVisual(c, entityVisuals);
            return (
              c.title.toLowerCase().includes(q) ||
              visual.label.toLowerCase().includes(q) ||
              c.messages.some((m) => m.content.toLowerCase().includes(q))
            );
          },
        )
      : conversations;
    const active = filtered.filter((c) => !c.archived);
    const archived = filtered.filter((c) => c.archived);
    const grouped = new Map<ConversationGroup, Conversation[]>();
    const now = Date.now();
    for (const c of active.sort((a, b) => b.updatedAt - a.updatedAt)) {
      const g = groupOf(c.updatedAt, now);
      const arr = grouped.get(g) ?? [];
      arr.push(c);
      grouped.set(g, arr);
    }
    return { active, archived, grouped };
  }, [conversations, entityVisuals, query]);

  const sortedArchived = useMemo(
    () => [...archived].sort((a, b) => b.updatedAt - a.updatedAt),
    [archived],
  );

  function startEdit(c: Conversation) {
    setEditingId(c.id);
    setEditingDraft(c.title);
  }

  function commitEdit() {
    if (editingId && editingDraft.trim()) {
      onRename(editingId, editingDraft.trim().slice(0, 80));
    }
    setEditingId(null);
    setEditingDraft("");
  }

  const containerClass = mobileOpen
    ? "fixed inset-0 z-40 lg:hidden bg-background/95 backdrop-blur-sm flex"
    : "hidden lg:flex";

  return (
    <>
      {/* Backdrop mobile */}
      {mobileOpen && (
        <button
          type="button"
          aria-label={copy.closeMenu}
          className="absolute inset-0 z-30 lg:hidden bg-black/40"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`${containerClass} w-[280px] flex-col flex-shrink-0 bg-surface border-r border-[var(--color-border)] z-40`}
      >
        <div className="flex-shrink-0 px-3 pt-3 pb-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onNew();
              onCloseMobile?.();
            }}
            className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-input bg-brand-primary text-on-primary text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Plus size={14} />
            {copy.newConversation}
          </button>
          {mobileOpen && (
            <button
              type="button"
              aria-label={copy.close}
              onClick={onCloseMobile}
              className="w-9 h-9 inline-flex items-center justify-center rounded-input border border-[var(--color-border)] text-text-muted hover:text-text-primary lg:hidden"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="flex-shrink-0 px-3 pb-2">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted/70" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.search}
              className="w-full bg-background border border-[var(--color-border)] rounded-input pl-7.5 pr-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted outline-none focus:border-[var(--color-border-mid)] transition-colors"
              style={{ paddingLeft: 28 }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-3">
          {active.length === 0 && archived.length === 0 && !query && (
            <div className="px-3 py-8 text-center">
              <MessageSquare size={20} className="mx-auto text-text-muted/50 mb-2" />
              <p className="text-[11px] text-text-muted/80 leading-snug">
                {copy.emptyTitle}
                <br />
                {copy.emptyDetail}
              </p>
            </div>
          )}

          {active.length === 0 && query && (
            <p className="px-3 py-6 text-center text-[11px] text-text-muted/80">
              {copy.noResults}
            </p>
          )}

          {(["today", "yesterday", "last7", "last30", "older"] as ConversationGroup[]).map((g) => {
            const items = grouped.get(g);
            if (!items || items.length === 0) return null;
            return (
              <div key={g} className="mb-3">
                <p className="px-2.5 pt-2 pb-1 text-[10px] uppercase tracking-wider text-text-muted/70 font-semibold">
                  {copy.groups[g]}
                </p>
                <ul className="space-y-0.5">
                  {items.map((c) => (
                    <ConversationItem
                      key={c.id}
                      conv={c}
                      active={c.id === activeId}
                      editing={editingId === c.id}
                      editingDraft={editingDraft}
                      onDraftChange={setEditingDraft}
                      onCommitEdit={commitEdit}
                      onCancelEdit={() => {
                        setEditingId(null);
                        setEditingDraft("");
                      }}
                      onSelect={() => {
                        onSelect(c.id);
                        onCloseMobile?.();
                      }}
                      onRename={() => startEdit(c)}
                      onArchive={() => onArchive(c.id)}
                      onDelete={() => {
                        if (confirm(copy.deleteConfirm(c.title))) {
                          onDelete(c.id);
                        }
                      }}
                      entityVisuals={entityVisuals}
                      copy={copy}
                    />
                  ))}
                </ul>
              </div>
            );
          })}

          {sortedArchived.length > 0 && (
            <div className="mt-2 border-t border-[var(--color-border)] pt-2">
              <button
                type="button"
                onClick={() => setArchivedOpen((v) => !v)}
                className="w-full px-2.5 py-1.5 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-text-muted/70 font-semibold hover:text-text-primary transition-colors"
              >
                {archivedOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                {copy.archived(sortedArchived.length)}
              </button>
              {archivedOpen && (
                <ul className="space-y-0.5 mt-1">
                  {sortedArchived.map((c) => (
                    <ConversationItem
                      key={c.id}
                      conv={c}
                      active={c.id === activeId}
                      editing={editingId === c.id}
                      editingDraft={editingDraft}
                      onDraftChange={setEditingDraft}
                      onCommitEdit={commitEdit}
                      onCancelEdit={() => {
                        setEditingId(null);
                        setEditingDraft("");
                      }}
                      onSelect={() => {
                        onSelect(c.id);
                        onCloseMobile?.();
                      }}
                      onRename={() => startEdit(c)}
                      onArchive={() => onUnarchive(c.id)}
                      onDelete={() => {
                        if (confirm(copy.deleteConfirm(c.title))) {
                          onDelete(c.id);
                        }
                      }}
                      isArchived
                      entityVisuals={entityVisuals}
                      copy={copy}
                    />
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="flex-shrink-0 px-3 py-2 border-t border-[var(--color-border)]">
          <p className="text-[10px] text-text-muted/70 leading-snug">
            {copy.localHistory}
            <br />
            {copy.approvedAudit} <span className="text-text-muted">apex_audit</span>.
          </p>
        </div>
      </aside>
    </>
  );
}

interface ItemProps {
  conv: Conversation;
  active: boolean;
  editing: boolean;
  editingDraft: string;
  onDraftChange: (v: string) => void;
  onCommitEdit: () => void;
  onCancelEdit: () => void;
  onSelect: () => void;
  onRename: () => void;
  onArchive: () => void;
  onDelete: () => void;
  isArchived?: boolean;
  entityVisuals: Record<string, ConversationEntityVisual>;
  copy: SidebarCopy;
}

function ConversationItem({
  conv,
  active,
  editing,
  editingDraft,
  onDraftChange,
  onCommitEdit,
  onCancelEdit,
  onSelect,
  onRename,
  onArchive,
  onDelete,
  isArchived,
  entityVisuals,
  copy,
}: ItemProps) {
  const meta = conv.mode ? MODE_META[conv.mode] : null;
  const visual = resolveConversationVisual(conv, entityVisuals);

  return (
    <li>
      <div
        className={`group relative rounded-input transition-colors ${
          active
            ? "bg-brand-primary-soft-15 border border-brand-primary-soft-30"
            : "hover:bg-[var(--material-card)] border border-transparent"
        }`}
      >
        <button
          type="button"
          onClick={onSelect}
          className="w-full text-left px-2.5 py-2 flex items-start gap-2.5"
        >
          <ConversationAvatar conv={conv} active={active} meta={meta} visual={visual} />
          <span className="flex-1 min-w-0">
            {editing ? (
              <input
                autoFocus
                type="text"
                value={editingDraft}
                onChange={(e) => onDraftChange(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onCommitEdit();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    onCancelEdit();
                  }
                }}
                onBlur={onCommitEdit}
                className="w-full bg-background border border-[var(--color-border-mid)] rounded text-xs px-1.5 py-0.5 outline-none"
              />
            ) : (
              <span className="block text-xs text-text-primary truncate font-medium">
                {conv.title}
              </span>
            )}
            <span className="flex items-center gap-1.5 mt-0.5">
              {meta && (
                <span className="text-[10px] text-text-muted truncate">{copy.modes[conv.mode!]}</span>
              )}
              {visual.label && (
                <>
                  {meta && <span className="text-text-muted/40">·</span>}
                  <span className="text-[10px] text-text-muted truncate">{visual.label}</span>
                </>
              )}
            </span>
          </span>
        </button>

        {!editing && (
          <div className="absolute right-1 top-1 flex gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              aria-label={copy.rename}
              title={copy.rename}
              onClick={(e) => {
                e.stopPropagation();
                onRename();
              }}
              className="w-6 h-6 inline-flex items-center justify-center rounded text-text-muted hover:text-text-primary hover:bg-background/60"
            >
              <Pencil size={11} />
            </button>
            <button
              type="button"
              aria-label={isArchived ? copy.unarchive : copy.archive}
              title={isArchived ? copy.unarchive : copy.archive}
              onClick={(e) => {
                e.stopPropagation();
                onArchive();
              }}
              className="w-6 h-6 inline-flex items-center justify-center rounded text-text-muted hover:text-text-primary hover:bg-background/60"
            >
              {isArchived ? <ArchiveRestore size={11} /> : <Archive size={11} />}
            </button>
            <button
              type="button"
              aria-label={copy.delete}
              title={copy.delete}
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="w-6 h-6 inline-flex items-center justify-center rounded text-text-muted hover:text-danger hover:bg-background/60"
            >
              <Trash2 size={11} />
            </button>
          </div>
        )}
      </div>
      <style jsx>{`
        @keyframes apex-sidebar-active-dot-kf {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.4); opacity: 0.6; }
        }
        :global(.apex-sidebar-active-dot) {
          animation: apex-sidebar-active-dot-kf 2s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          :global(.apex-sidebar-active-dot) { animation: none !important; }
        }
      `}</style>
    </li>
  );
}

function entityKey(conv: Conversation): string | null {
  return conv.entityRef ? `${conv.entityRef.type}:${conv.entityRef.id}` : null;
}

function resolveConversationVisual(
  conv: Conversation,
  entityVisuals: Record<string, ConversationEntityVisual>,
): ConversationEntityVisual {
  const key = entityKey(conv);
  const visual = key ? entityVisuals[key] : undefined;
  return {
    label: visual?.label ?? conv.entityLabel ?? "",
    avatarUrl: visual?.avatarUrl ?? null,
  };
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function ConversationAvatar({
  conv,
  active,
  meta,
  visual,
}: {
  conv: Conversation;
  active: boolean;
  meta: { rgb: string; Icon: LucideIcon } | null;
  visual: ConversationEntityVisual;
}) {
  const hasEntity = Boolean(conv.entityRef);
  const label = visual.label.trim();
  const avatarUrl = visual.avatarUrl;

  if (hasEntity && label) {
    const initials = initialsOf(label);
    return (
      <span
        role={avatarUrl ? undefined : "img"}
        aria-label={avatarUrl ? undefined : label}
        className={`relative mt-0.5 inline-flex h-8 w-8 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border text-[11px] font-extrabold transition-all ${
          active
            ? "border-brand-primary/70 shadow-[0_0_22px_rgb(var(--color-primary-rgb)/0.22)]"
            : "border-[var(--color-border)]"
        }`}
        style={{
          background: avatarUrl
            ? "var(--material-card)"
            : `rgb(${meta?.rgb ?? "var(--color-primary-rgb)"} / ${active ? 0.24 : 0.16})`,
          color: meta ? `rgb(${meta.rgb})` : "rgb(var(--color-primary-rgb))",
        }}
      >
        <span className="absolute inset-0 grid place-items-center">{initials}</span>
        {avatarUrl && (
          <img
            src={avatarUrl}
            alt={label}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        )}
        <span className="pointer-events-none absolute inset-0 rounded-full bg-[linear-gradient(145deg,rgba(255,255,255,0.18),transparent_45%,rgba(0,0,0,0.18))]" />
        {active && (
          <span
            className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface apex-sidebar-active-dot"
            style={{ background: meta ? `rgb(${meta.rgb})` : "rgb(var(--color-primary-rgb))" }}
            aria-hidden
          />
        )}
      </span>
    );
  }

  const Icon = meta?.Icon ?? MessageSquare;

  if (!hasEntity) {
    return (
      <span
        role="img"
        aria-label="Apex"
        className={`relative mt-0.5 inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border transition-all ${
          active
            ? "border-brand-primary/60 bg-brand-primary-soft-15 shadow-[0_0_22px_rgb(var(--color-primary-rgb)/0.22)]"
            : "border-brand-primary-soft-20 bg-brand-primary-soft-10"
        }`}
      >
        <ApexClinicoIcon size={15} className="text-brand-primary" />
        <span className="pointer-events-none absolute inset-1 rounded-full border border-brand-primary/20" aria-hidden />
      </span>
    );
  }

  return (
    <span
      className={`relative mt-0.5 inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${active ? "apex-sidebar-active-glow" : ""}`}
      style={
        meta
          ? {
              background: `rgb(${meta.rgb} / 0.12)`,
              border: `1px solid rgb(${meta.rgb} / ${active ? 0.45 : 0.25})`,
            }
          : {
              background: "var(--material-card)",
              border: "1px solid var(--color-border)",
            }
      }
    >
      <Icon
        size={14}
        style={meta ? { color: `rgb(${meta.rgb})` } : { color: "var(--color-muted)" }}
      />
      {active && meta && (
        <span
          className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full apex-sidebar-active-dot"
          style={{ background: `rgb(${meta.rgb})`, boxShadow: `0 0 6px rgb(${meta.rgb})` }}
          aria-hidden
        />
      )}
    </span>
  );
}
