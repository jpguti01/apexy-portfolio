"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CalendarPlus,
  FilePlus2,
  Search,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { getNavItemsForSpecialty } from "@/lib/doctor/nav-config";
import { doctorNavKeyForHref, doctorQuickActionKeyForHref } from "@/lib/doctor/nav-i18n";
import { getSpecialistAppConfig } from "@/lib/doctor/specialist-apps";
import { startRouteProgressForHref } from "@/components/nav/route-progress-bar";

type CommandItem = {
  id: string;
  label: string;
  description?: string;
  icon: LucideIcon;
  section: "navigate" | "quick_actions";
  keywords?: string;
  shortcut?: string;
  onSelect: () => void;
};

interface Props {
  specialty: string | null;
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ specialty, open, onClose }: Props) {
  const t = useTranslations("doctor");
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const appConfig = useMemo(() => getSpecialistAppConfig(specialty), [specialty]);
  const go = useCallback((href: string) => {
    startRouteProgressForHref(href);
    router.push(href);
  }, [router]);

  const items = useMemo<CommandItem[]>(() => {
    const navCommands: CommandItem[] = getNavItemsForSpecialty(specialty).map((n) => ({
      ...(() => {
        const navKey = doctorNavKeyForHref(n.href);
        return {
          label: navKey ? t(`nav.items.${navKey}`) : n.label,
          description: navKey && t.has(`nav.descriptions.${navKey}`)
            ? t(`nav.descriptions.${navKey}`)
            : n.description,
        };
      })(),
      id: `nav:${n.href}`,
      icon: n.icon,
      section: "navigate",
      keywords: `${n.label} ${n.href}`,
      shortcut: n.shortcut,
      onSelect: () => go(n.href),
    }));

    const quickActionCommands: CommandItem[] = appConfig.quickActions.map((action) => ({
      ...(() => {
        const actionKey = doctorQuickActionKeyForHref(action.href);
        return {
          label: actionKey ? t(`dashboard.quick_actions.${actionKey}`) : action.label,
          description: t(`shell.apps.${appConfig.kind}`),
        };
      })(),
      id: `quick:${action.href}`,
      icon: action.icon,
      section: "quick_actions",
      keywords: `${action.label} ${action.href}`,
      onSelect: () => go(action.href),
    }));

    const fallbackActionCommands: CommandItem[] = [
      { id: "action:new-slot", label: t("command.actions.add_slot"), description: t("command.descriptions.add_slot"), icon: CalendarPlus, section: "quick_actions" as const, keywords: "agenda slot horário schedule", onSelect: () => go("/agenda") },
      { id: "action:new-nutrition", label: t("dashboard.quick_actions.new_nutrition_plan"), description: t("command.descriptions.new_nutrition_plan"), icon: FilePlus2, section: "quick_actions" as const, keywords: "prescrição dieta nutrition", onSelect: () => go("/prescricoes") },
      { id: "action:new-workout", label: t("dashboard.quick_actions.new_workout_plan"), description: t("command.descriptions.new_workout_plan"), icon: FilePlus2, section: "quick_actions" as const, keywords: "prescrição treino workout", onSelect: () => go("/prescricoes?tab=treino") },
      { id: "action:new-patient", label: t("command.actions.view_patients"), description: t("command.descriptions.view_patients"), icon: UserPlus, section: "quick_actions" as const, keywords: "paciente ficha patient", onSelect: () => go("/pacientes") },
    ];

    const actionCommands = quickActionCommands.length > 0 ? quickActionCommands : fallbackActionCommands;

    return [...navCommands, ...actionCommands];
  }, [appConfig, go, specialty, t]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const hay = `${item.label} ${item.description ?? ""} ${item.keywords ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, CommandItem[]>();
    for (const item of filtered) {
      const arr = map.get(item.section) ?? [];
      arr.push(item);
      map.set(item.section, arr);
    }
    return Array.from(map.entries());
  }, [filtered]);

  useEffect(() => { setCursor(0); }, [query, open]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 10);
    else setQuery("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
      if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(c + 1, filtered.length - 1)); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); return; }
      if (e.key === "Enter") {
        e.preventDefault();
        const target = filtered[cursor];
        if (target) { target.onSelect(); onClose(); }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, filtered, cursor, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="palette"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4"
          onClick={onClose}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <motion.div
            initial={{ y: -8, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: -8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label={t("topbar.open_command_palette")}
            className="relative w-full max-w-xl bg-surface border border-[var(--color-border)] rounded-card shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--color-border)]">
              <Search size={16} className="text-text-muted flex-shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("command.placeholder")}
                aria-label={t("command.placeholder")}
                className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-muted outline-none"
              />
              <kbd className="hidden sm:inline-block text-[10px] text-text-muted bg-[var(--material-control)] border border-[var(--color-border)] rounded px-1.5 py-0.5">ESC</kbd>
            </div>

            <div className="max-h-[50vh] overflow-y-auto py-2">
              {filtered.length === 0 && (
                <p className="px-4 py-8 text-center text-sm text-text-muted">
                  {t("command.empty", { query })}
                </p>
              )}

              {grouped.map(([section, sectionItems]) => (
                <div key={section} className="mb-2">
                  <p className="px-4 pt-2 pb-1 text-[10px] font-semibold text-text-muted uppercase tracking-wider">{t(`command.sections.${section}`)}</p>
                  {sectionItems.map((item) => {
                    const globalIndex = filtered.indexOf(item);
                    const isActive = globalIndex === cursor;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-active={isActive}
                        onMouseEnter={() => setCursor(globalIndex)}
                        onClick={() => { item.onSelect(); onClose(); }}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${isActive ? "bg-[var(--material-active)]" : "hover:bg-[var(--material-card)]"}`}
                      >
                        <span className={`w-7 h-7 rounded-input flex items-center justify-center flex-shrink-0 ${isActive ? "bg-brand-primary text-on-primary" : "bg-[var(--material-control)] text-text-muted"}`}>
                          <Icon size={14} />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-sm text-text-primary truncate">{item.label}</span>
                          {item.description && <span className="block text-xs text-text-muted truncate">{item.description}</span>}
                        </span>
                        {item.shortcut && (
                          <kbd className="text-[10px] text-text-muted bg-[var(--material-control)] border border-[var(--color-border)] rounded px-1.5 py-0.5 flex-shrink-0">{item.shortcut}</kbd>
                        )}
                        {isActive && <ArrowRight size={13} className="text-text-muted flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="px-4 py-2 border-t border-[var(--color-border)] flex items-center gap-4 text-[10px] text-text-muted">
              <span className="flex items-center gap-1.5"><kbd className="bg-[var(--material-control)] border border-[var(--color-border)] rounded px-1 py-0.5">↑↓</kbd>{t("command.footer.navigate")}</span>
              <span className="flex items-center gap-1.5"><kbd className="bg-[var(--material-control)] border border-[var(--color-border)] rounded px-1 py-0.5">⏎</kbd>{t("command.footer.select")}</span>
              <span className="flex items-center gap-1.5 ml-auto"><kbd className="bg-[var(--material-control)] border border-[var(--color-border)] rounded px-1 py-0.5">g</kbd><span>{t("command.footer.chord")}</span></span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
