"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { Cake, ChevronRight, Search, X } from "lucide-react";
import { TierBadge } from "@/components/tiers/TierBadge";
import type { Tier } from "@/lib/tiers";
import { isBirthdayToday } from "@/lib/doctor/birthdays";
import { Avatar2 } from "@/components/ui-2.0/avatar";

export type PatientRow = {
  id: string;
  name: string;
  avatarUrl: string | null;
  goal: string | null;
  birthDate: string | null;
  tier: string;
  lastCheckin: { weightKg: number | null; date: string } | null;
  claimStatus: "claimed" | "unclaimed";
  inviteState: "active" | "expired" | null;
};

type Filter = "all" | "recent" | "stale" | "no-checkin" | "drafts";
type SortKey = "name" | "last_checkin" | "recent_first";
type PatientsLocale = "pt-BR" | "en" | "es" | "fr" | "de" | "zh-CN";

interface Props {
  patients: PatientRow[];
}

const PATIENTS_COPY: Record<PatientsLocale, {
  searchPlaceholder: string;
  clear: string;
  sort: Record<SortKey, string>;
  filters: Record<Filter, string>;
  emptyFiltered: string;
  years: string;
  birthdayToday: string;
  draft: string;
  draftWarning: string;
  noGoal: string;
  inviteExpired: string;
  inviteSent: string;
  noCheckin: string;
  today: string;
  yesterday: string;
  daysAgo: (days: number) => string;
}> = {
  "pt-BR": {
    searchPlaceholder: "Buscar por nome ou objetivo...",
    clear: "Limpar",
    sort: {
      recent_first: "Mais recentes primeiro",
      name: "Nome (A-Z)",
      last_checkin: "Ultimo check-in",
    },
    filters: {
      all: "Todos",
      recent: "Ativos (<=3d)",
      stale: "Inativos (5+d)",
      "no-checkin": "Sem check-in",
      drafts: "Rascunhos",
    },
    emptyFiltered: "Nenhum paciente encontrado com esses filtros.",
    years: "anos",
    birthdayToday: "Aniversario hoje",
    draft: "Rascunho",
    draftWarning: "Rascunho",
    noGoal: "Sem objetivo definido",
    inviteExpired: "Convite expirado",
    inviteSent: "Convite enviado",
    noCheckin: "Sem check-in",
    today: "hoje",
    yesterday: "ontem",
    daysAgo: (days) => `${days}d atras`,
  },
  en: {
    searchPlaceholder: "Search by name or goal...",
    clear: "Clear",
    sort: {
      recent_first: "Most recent first",
      name: "Name (A-Z)",
      last_checkin: "Last check-in",
    },
    filters: {
      all: "All",
      recent: "Active (<=3d)",
      stale: "Inactive (5+d)",
      "no-checkin": "No check-in",
      drafts: "Drafts",
    },
    emptyFiltered: "No patients found with these filters.",
    years: "years",
    birthdayToday: "Birthday today",
    draft: "Draft",
    draftWarning: "Draft",
    noGoal: "No goal defined",
    inviteExpired: "Invitation expired",
    inviteSent: "Invitation sent",
    noCheckin: "No check-in",
    today: "today",
    yesterday: "yesterday",
    daysAgo: (days) => `${days}d ago`,
  },
  es: {
    searchPlaceholder: "Buscar por nombre u objetivo...",
    clear: "Limpiar",
    sort: {
      recent_first: "Mas recientes primero",
      name: "Nombre (A-Z)",
      last_checkin: "Ultimo check-in",
    },
    filters: {
      all: "Todos",
      recent: "Activos (<=3d)",
      stale: "Inactivos (5+d)",
      "no-checkin": "Sin check-in",
      drafts: "Borradores",
    },
    emptyFiltered: "No se encontraron pacientes con estos filtros.",
    years: "anos",
    birthdayToday: "Cumpleanos hoy",
    draft: "Borrador",
    draftWarning: "Borrador",
    noGoal: "Sin objetivo definido",
    inviteExpired: "Invitacion caducada",
    inviteSent: "Invitacion enviada",
    noCheckin: "Sin check-in",
    today: "hoy",
    yesterday: "ayer",
    daysAgo: (days) => `hace ${days}d`,
  },
  fr: {
    searchPlaceholder: "Rechercher par nom ou objectif...",
    clear: "Effacer",
    sort: {
      recent_first: "Plus recents d'abord",
      name: "Nom (A-Z)",
      last_checkin: "Dernier check-in",
    },
    filters: {
      all: "Tous",
      recent: "Actifs (<=3 j)",
      stale: "Inactifs (5 j+)",
      "no-checkin": "Sans check-in",
      drafts: "Brouillons",
    },
    emptyFiltered: "Aucun patient trouve avec ces filtres.",
    years: "ans",
    birthdayToday: "Anniversaire aujourd'hui",
    draft: "Brouillon",
    draftWarning: "Brouillon",
    noGoal: "Aucun objectif defini",
    inviteExpired: "Invitation expiree",
    inviteSent: "Invitation envoyee",
    noCheckin: "Sans check-in",
    today: "aujourd'hui",
    yesterday: "hier",
    daysAgo: (days) => `il y a ${days} j`,
  },
  de: {
    searchPlaceholder: "Nach Name oder Ziel suchen...",
    clear: "Leeren",
    sort: {
      recent_first: "Neueste zuerst",
      name: "Name (A-Z)",
      last_checkin: "Letzter Check-in",
    },
    filters: {
      all: "Alle",
      recent: "Aktiv (<=3 T)",
      stale: "Inaktiv (5+ T)",
      "no-checkin": "Kein Check-in",
      drafts: "Entwurfe",
    },
    emptyFiltered: "Keine Patienten mit diesen Filtern gefunden.",
    years: "Jahre",
    birthdayToday: "Heute Geburtstag",
    draft: "Entwurf",
    draftWarning: "Entwurf",
    noGoal: "Kein Ziel definiert",
    inviteExpired: "Einladung abgelaufen",
    inviteSent: "Einladung gesendet",
    noCheckin: "Kein Check-in",
    today: "heute",
    yesterday: "gestern",
    daysAgo: (days) => `vor ${days} T.`,
  },
  "zh-CN": {
    searchPlaceholder: "按姓名或目标搜索...",
    clear: "清除",
    sort: {
      recent_first: "最新优先",
      name: "姓名 (A-Z)",
      last_checkin: "最近打卡",
    },
    filters: {
      all: "全部",
      recent: "活跃 (<=3天)",
      stale: "不活跃 (5天+)",
      "no-checkin": "无打卡",
      drafts: "草稿",
    },
    emptyFiltered: "没有符合筛选条件的患者。",
    years: "岁",
    birthdayToday: "今天生日",
    draft: "草稿",
    draftWarning: "草稿",
    noGoal: "未设置目标",
    inviteExpired: "邀请已过期",
    inviteSent: "邀请已发送",
    noCheckin: "无打卡",
    today: "今天",
    yesterday: "昨天",
    daysAgo: (days) => `${days} 天前`,
  },
};

function getPatientsCopy(locale: string) {
  return PATIENTS_COPY[(locale in PATIENTS_COPY ? locale : "pt-BR") as PatientsLocale];
}

function daysSince(date: string): number {
  return Math.floor((Date.now() - new Date(date + "T00:00:00").getTime()) / (1000 * 60 * 60 * 24));
}

function ageFromBirth(b: string | null): number | null {
  if (!b) return null;
  return Math.floor((Date.now() - new Date(b).getTime()) / (1000 * 60 * 60 * 24 * 365.25));
}

function initialsOf(name: string): string {
  return name.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase() || "?";
}

export function PatientsList({ patients }: Props) {
  const rawLocale = useLocale();
  const locale = (rawLocale in PATIENTS_COPY ? rawLocale : "pt-BR") as PatientsLocale;
  const copy = getPatientsCopy(locale);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<SortKey>("recent_first");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let result = patients.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.goal ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filter === "drafts") return p.claimStatus === "unclaimed";
      if (filter === "recent") {
        return p.claimStatus === "claimed" && !!p.lastCheckin && daysSince(p.lastCheckin.date) <= 3;
      }
      if (filter === "stale") {
        return p.claimStatus === "claimed" && !!p.lastCheckin && daysSince(p.lastCheckin.date) > 5;
      }
      if (filter === "no-checkin") return p.claimStatus === "claimed" && !p.lastCheckin;
      return true;
    });
    if (sort === "name") result = [...result].sort((a, b) => a.name.localeCompare(b.name, locale));
    else if (sort === "last_checkin") {
      result = [...result].sort((a, b) => (b.lastCheckin?.date ?? "").localeCompare(a.lastCheckin?.date ?? ""));
    }
    return result;
  }, [patients, query, filter, sort, locale]);

  const counts = useMemo(() => ({
    all: patients.length,
    recent: patients.filter((p) => p.claimStatus === "claimed" && !!p.lastCheckin && daysSince(p.lastCheckin.date) <= 3).length,
    stale: patients.filter((p) => p.claimStatus === "claimed" && !!p.lastCheckin && daysSince(p.lastCheckin.date) > 5).length,
    noCheckin: patients.filter((p) => p.claimStatus === "claimed" && !p.lastCheckin).length,
    drafts: patients.filter((p) => p.claimStatus === "unclaimed").length,
  }), [patients]);

  const chips: Array<{ id: Filter; label: string; count: number }> = [
    { id: "all", label: copy.filters.all, count: counts.all },
    { id: "recent", label: copy.filters.recent, count: counts.recent },
    { id: "stale", label: copy.filters.stale, count: counts.stale },
    { id: "no-checkin", label: copy.filters["no-checkin"], count: counts.noCheckin },
    ...(counts.drafts > 0
      ? [{ id: "drafts" as Filter, label: copy.filters.drafts, count: counts.drafts }]
      : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full bg-surface border border-[var(--color-border)] rounded-input pl-9 pr-9 py-2 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-[var(--color-border-mid)] transition-colors"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-text-muted hover:text-text-primary"
              aria-label={copy.clear}
            >
              <X size={13} />
            </button>
          )}
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          className="bg-surface border border-[var(--color-border)] rounded-input px-3 py-2 text-xs text-text-primary outline-none"
        >
          <option value="recent_first">{copy.sort.recent_first}</option>
          <option value="name">{copy.sort.name}</option>
          <option value="last_checkin">{copy.sort.last_checkin}</option>
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        {chips.map((chip) => {
          const active = filter === chip.id;
          return (
            <button
              key={chip.id}
              onClick={() => setFilter(chip.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${active ? "bg-brand-primary text-on-primary border border-transparent" : "bg-surface text-text-muted border border-[var(--color-border)] hover:text-text-primary hover:border-[var(--color-border-mid)]"}`}
            >
              {chip.label}
              <span className={`text-[10px] rounded-full px-1.5 py-0.5 ${active ? "bg-white/15" : "bg-[var(--material-control)] text-text-muted"}`}>{chip.count}</span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-surface rounded-card border border-[var(--color-border)] p-10 text-center">
          <p className="text-sm text-text-muted">{copy.emptyFiltered}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((patient) => {
            const age = ageFromBirth(patient.birthDate);
            const birthdayToday = isBirthdayToday(patient.birthDate, new Date());
            const isDraft = patient.claimStatus === "unclaimed";
            const d = patient.lastCheckin ? daysSince(patient.lastCheckin.date) : null;
            const checkinLabel = !patient.lastCheckin
              ? copy.noCheckin
              : d === 0
                ? copy.today
                : d === 1
                  ? copy.yesterday
                  : copy.daysAgo(d ?? 0);
            const isStale = d !== null && d > 5;
            return (
              <Link
                key={patient.id}
                href={`/pacientes/${patient.id}`}
                className="flex items-center gap-4 bg-surface rounded-card border border-[var(--color-border)] p-4 hover:border-[var(--color-border-mid)] hover:bg-[var(--material-card)] transition-all group"
              >
                <Avatar2
                  initials={initialsOf(patient.name)}
                  src={patient.avatarUrl ?? undefined}
                  alt={patient.name}
                  size={48}
                  className="flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-text-primary">{patient.name}</p>
                    {age !== null && <span className="text-xs text-text-muted">{age} {copy.years}</span>}
                    {birthdayToday && (
                      <span
                        title={copy.birthdayToday}
                        className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-brand-primary-soft-15 text-brand-primary border border-brand-primary/30"
                      >
                        <Cake size={10} />
                        {copy.birthdayToday}
                      </span>
                    )}
                    {isDraft ? (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border ${
                          patient.inviteState === "expired"
                            ? "bg-amber-500/10 text-amber-500 border-amber-500/30"
                            : "bg-app-bg2 text-text-muted border-[var(--color-border)]"
                        }`}
                      >
                        {patient.inviteState === "expired" ? `${copy.draftWarning} !` : copy.draft}
                      </span>
                    ) : (
                      <TierBadge tier={(patient.tier ?? "free") as Tier} size="sm" />
                    )}
                  </div>
                  <p className="text-xs text-text-muted truncate mt-0.5">{patient.goal ?? copy.noGoal}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  {isDraft ? (
                    <p className="text-xs text-text-muted">
                      {patient.inviteState === "expired" ? copy.inviteExpired : copy.inviteSent}
                    </p>
                  ) : patient.lastCheckin ? (
                    <>
                      <p className="text-sm font-semibold text-text-primary">
                        {patient.lastCheckin.weightKg != null ? `${patient.lastCheckin.weightKg} kg` : "-"}
                      </p>
                      <p className={`text-xs mt-0.5 ${isStale ? "text-[#F59E0B]" : "text-text-muted"}`}>{checkinLabel}</p>
                    </>
                  ) : (
                    <p className="text-xs text-text-muted">{copy.noCheckin}</p>
                  )}
                </div>
                <ChevronRight size={14} className="text-text-muted flex-shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
