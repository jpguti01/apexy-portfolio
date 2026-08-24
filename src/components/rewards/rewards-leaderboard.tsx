"use client";

import { useEffect, useState } from "react";
import { Award, Gem, Medal, Trophy, TrendingUp, type LucideIcon } from "lucide-react";
import { ApexyIconBadge, apexyIconToneFromRgb } from "@/components/brand/apexy-icon-badge";

type Window = 'week' | 'month' | 'alltime';

interface Entry {
  rank: number;
  displayName: string;
  points: number;
  level: 'bronze' | 'prata' | 'ouro' | 'platina';
  isMe: boolean;
}

const LEVEL_ICON: Record<string, LucideIcon> = {
  bronze: Award,
  prata: Medal,
  ouro: Trophy,
  platina: Gem,
};

const LEVEL_RGB: Record<string, string> = {
  bronze: '180 130 80',
  prata: '180 180 195',
  ouro: '234 179 8',
  platina: '212 245 106',
};

export function RewardsLeaderboard() {
  const [window, setWindow] = useState<Window>('week');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [myEntry, setMyEntry] = useState<Entry | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/rewards/leaderboard?window=${window}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.enabled) {
          setEntries(j.entries ?? []);
          setMyEntry(j.myEntry ?? null);
        } else {
          setEntries([]);
          setMyEntry(null);
        }
      })
      .catch(() => {
        setEntries([]);
        setMyEntry(null);
      })
      .finally(() => setLoading(false));
  }, [window]);

  return (
    <div className="bg-surface border border-[var(--color-border)] rounded-card overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--color-border)] flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <Trophy size={14} className="text-brand-primary" />
            <p className="text-sm font-semibold text-text-primary">Ranking</p>
          </div>
          <p className="text-xs text-text-muted">
            Top 10 doctors com mais pontos no período. Identidade anonimizada.
          </p>
        </div>
        <div className="inline-flex bg-background border border-[var(--color-border)] rounded-input p-0.5">
          {(['week', 'month', 'alltime'] as Window[]).map((w) => (
            <button
              key={w}
              onClick={() => setWindow(w)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-[calc(var(--radius-input)-2px)] transition-colors ${
                window === w
                  ? 'bg-[var(--material-active)] text-text-primary'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              {w === 'week' ? '7d' : w === 'month' ? '30d' : 'Total'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="px-5 py-10 text-center text-xs text-text-muted">Carregando…</div>
      ) : entries.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <TrendingUp size={28} className="text-text-muted/40 mx-auto mb-2" />
          <p className="text-sm text-text-primary mb-1">Sem ranking ainda</p>
          <p className="text-xs text-text-muted max-w-xs mx-auto">
            Quando outros doctors começarem a ganhar pontos no período, eles aparecem aqui.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--color-hairline)]">
          {entries.map((e) => (
            <LeaderboardRow key={`${e.rank}-${e.displayName}`} entry={e} />
          ))}
          {myEntry && !entries.some((e) => e.isMe) && (
            <>
              <div className="px-5 py-1.5 text-[10px] uppercase tracking-widest text-text-muted/60 bg-[var(--material-card)]/30 text-center">
                · · ·
              </div>
              <LeaderboardRow entry={myEntry} />
            </>
          )}
        </div>
      )}
    </div>
  );
}

function LeaderboardRow({ entry }: { entry: Entry }) {
  const LevelIcon = LEVEL_ICON[entry.level] ?? Award;
  const rgb = LEVEL_RGB[entry.level] ?? LEVEL_RGB.bronze;
  const rankBadge = entry.rank > 0 ? `#${entry.rank}` : '·';

  return (
    <div
      className={`px-5 py-2.5 flex items-center gap-3 transition-colors ${entry.isMe ? '' : 'hover:bg-[var(--material-card)]/30'}`}
      style={
        entry.isMe
          ? {
              background:
                'linear-gradient(90deg, rgb(var(--color-primary-rgb) / 0.08), transparent 80%)',
              borderLeft: '3px solid rgb(var(--color-primary-rgb))',
            }
          : undefined
      }
    >
      <span
        className="w-7 text-center text-xs font-bold tabular-nums text-text-muted flex-shrink-0"
        aria-label={`Posição ${entry.rank > 0 ? entry.rank : '+10'}`}
      >
        {rankBadge}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p
            className={`text-sm truncate ${entry.isMe ? 'font-semibold text-brand-primary' : 'text-text-primary'}`}
          >
            {entry.displayName}
          </p>
          <ApexyIconBadge icon={LevelIcon} rgb={rgb} tone={apexyIconToneFromRgb(rgb)} size="xs" active={entry.rank <= 3 && entry.rank > 0} />
        </div>
      </div>
      <p className="text-sm font-semibold text-text-primary tabular-nums whitespace-nowrap">
        {entry.points.toLocaleString('pt-BR')}{' '}
        <span className="text-text-muted font-normal text-xs">pts</span>
      </p>
    </div>
  );
}
