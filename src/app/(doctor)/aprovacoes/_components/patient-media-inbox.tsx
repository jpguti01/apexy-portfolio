'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  CheckCheck,
  Dumbbell,
  Eye,
  ExternalLink,
  ImageIcon,
  PlayCircle,
  Utensils,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { PatientMediaCategory, PatientMediaNotification } from '@/lib/doctor/media-notifications';

type FilterKey = 'all' | 'meal' | 'workout' | 'progress';

interface Props {
  items: PatientMediaNotification[];
}

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'Tudo' },
  { key: 'meal', label: 'Refeições' },
  { key: 'workout', label: 'Treinos' },
  { key: 'progress', label: 'Evolução' },
];

const CATEGORY_META: Record<PatientMediaCategory, { icon: LucideIcon; label: string; tone: string }> = {
  meal: { icon: Utensils, label: 'Refeição', tone: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/20' },
  progress: { icon: Activity, label: 'Evolução', tone: 'text-sky-300 bg-sky-400/10 border-sky-400/20' },
  workout: { icon: Dumbbell, label: 'Treino', tone: 'text-brand-primary bg-brand-primary/10 border-brand-primary/25' },
  exercise: { icon: PlayCircle, label: 'Exercício', tone: 'text-violet-300 bg-violet-400/10 border-violet-400/20' },
  gym: { icon: Dumbbell, label: 'Academia', tone: 'text-orange-300 bg-orange-400/10 border-orange-400/20' },
  other: { icon: ImageIcon, label: 'Envio', tone: 'text-text-muted bg-white/5 border-white/10' },
};

export function PatientMediaInbox({ items }: Props) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [localItems, setLocalItems] = useState(items);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return localItems;
    if (filter === 'workout') {
      return localItems.filter((item) => ['workout', 'exercise', 'gym'].includes(item.category));
    }
    return localItems.filter((item) => item.category === filter);
  }, [filter, localItems]);

  const selectedItem = useMemo(() => {
    if (!selectedItemId) return null;
    return localItems.find((item) => item.id === selectedItemId) ?? null;
  }, [localItems, selectedItemId]);

  useEffect(() => {
    if (!selectedItemId) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setSelectedItemId(null);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedItemId]);

  async function markRead(item: PatientMediaNotification) {
    if (item.readAt) return;
    setBusyId(item.id);
    try {
      if (!item.isDemo) {
        const res = await fetch(`/api/doctor/notifications/${item.id}/read`, { method: 'POST' });
        if (!res.ok) {
          setBusyId(null);
          return;
        }
      }
      const now = new Date().toISOString();
      setLocalItems((current) =>
        current.map((entry) => entry.id === item.id ? { ...entry, readAt: entry.readAt ?? now } : entry),
      );
      window.dispatchEvent(new CustomEvent('apexy:doctor-media-read'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-primary">Pacientes</p>
          <h2 className="font-syne text-xl font-bold text-text-primary">Notificações e mídias</h2>
        </div>
        <div className="flex rounded-full border border-white/10 bg-white/[0.03] p-1">
          {FILTERS.map((entry) => (
            <button
              key={entry.key}
              type="button"
              onClick={() => setFilter(entry.key)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                filter === entry.key
                  ? 'bg-brand-primary text-black'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="rounded-2xl theme-subpanel p-6 text-center">
          <ImageIcon className="mx-auto size-9 text-text-muted/50" />
          <p className="mt-3 text-sm font-medium text-text-primary">Nenhum envio nesta fila</p>
          <p className="mt-1 text-xs text-text-muted">
            Fotos de refeições, evolução, treino e vídeos aparecem aqui quando o paciente envia pelo app.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {filteredItems.map((item) => (
            <MediaCard
              key={item.id}
              item={item}
              busy={busyId === item.id}
              onOpen={() => setSelectedItemId(item.id)}
              onMarkRead={() => markRead(item)}
            />
          ))}
        </div>
      )}

      {selectedItem && (
        <MediaPreviewModal
          item={selectedItem}
          busy={busyId === selectedItem.id}
          onClose={() => setSelectedItemId(null)}
          onMarkRead={() => markRead(selectedItem)}
        />
      )}
    </section>
  );
}

function MediaCard({
  item,
  busy,
  onOpen,
  onMarkRead,
}: {
  item: PatientMediaNotification;
  busy: boolean;
  onOpen: () => void;
  onMarkRead: () => void;
}) {
  const meta = CATEGORY_META[item.category];
  const Icon = meta.icon;
  const isUnread = item.readAt === null;

  return (
    <article className={`overflow-hidden rounded-2xl border bg-[var(--material-card,rgba(255,255,255,0.03))] ${
      isUnread ? 'border-brand-primary/35 shadow-[0_0_28px_rgba(212,245,106,0.08)]' : 'border-[var(--theme-border-soft)]'
    }`}>
      <div className="relative aspect-[4/3] bg-[var(--theme-subpanel-bg)]">
        {item.mediaUrl ? (
          item.mediaKind === 'video' && !item.isDemo ? (
            <video src={item.mediaUrl} controls className="h-full w-full object-cover bg-black" />
          ) : (
            <img src={item.mediaUrl} alt={item.mediaAlt} className="h-full w-full object-cover" />
          )
        ) : (
          <div className="flex h-full w-full items-center justify-center text-text-muted">
            <ImageIcon className="size-9" />
          </div>
        )}
        {item.mediaKind === 'video' && (item.isDemo || !item.mediaUrl) && (
          <div className="absolute inset-0 grid place-items-center bg-black/20">
            <span className="grid size-12 place-items-center rounded-full border border-white/20 bg-black/55 text-white">
              <PlayCircle size={24} />
            </span>
          </div>
        )}
        {isUnread && <span className="absolute right-3 top-3 size-2.5 rounded-full bg-brand-primary" />}
      </div>

      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${meta.tone}`}>
              <Icon size={12} />
              {meta.label}
            </span>
            <h3 className="mt-2 line-clamp-2 font-syne text-base font-bold text-text-primary">{item.title}</h3>
          </div>
          <span className="shrink-0 text-[11px] text-text-muted">{timeAgo(item.createdAt)}</span>
        </div>

        <div className="flex items-center gap-2">
          {item.patientAvatarUrl ? (
            <img src={item.patientAvatarUrl} alt={item.patientName} className="size-7 rounded-full border border-[var(--theme-border-soft)] object-cover" />
          ) : (
            <div className="grid size-7 place-items-center rounded-full border border-[var(--theme-border-soft)] bg-[var(--material-control)] text-[10px] font-bold">
              {initials(item.patientName)}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-text-primary">{item.patientName}</p>
            <p className="truncate text-xs text-text-muted">{item.summary}</p>
          </div>
        </div>

        <p className="rounded-xl theme-subpanel px-3 py-2 text-xs text-text-muted">
          {item.detail}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brand-primary px-3 text-xs font-bold text-black"
          >
            <Eye size={13} />
            Abrir
          </button>
          <button
            type="button"
            onClick={onMarkRead}
            disabled={busy || !isUnread}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--theme-border-soft)] bg-[var(--material-control)] px-3 text-xs font-semibold text-text-muted transition hover:text-text-primary disabled:opacity-45"
          >
            <CheckCheck size={13} />
            {isUnread ? 'Marcar lida' : 'Lida'}
          </button>
          <span className="ml-auto text-[10px] font-semibold uppercase tracking-[0.12em] text-text-muted">
            {item.sourceLabel}
          </span>
        </div>
      </div>
    </article>
  );
}

function MediaPreviewModal({
  item,
  busy,
  onClose,
  onMarkRead,
}: {
  item: PatientMediaNotification;
  busy: boolean;
  onClose: () => void;
  onMarkRead: () => void;
}) {
  const meta = CATEGORY_META[item.category];
  const Icon = meta.icon;
  const isUnread = item.readAt === null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`media-preview-title-${item.id}`}
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        className="max-h-[94vh] w-full max-w-5xl overflow-hidden rounded-t-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] shadow-2xl sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] p-4 sm:p-5">
          <div className="min-w-0">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${meta.tone}`}>
              <Icon size={12} />
              {meta.label}
            </span>
            <h2 id={`media-preview-title-${item.id}`} className="mt-2 font-syne text-xl font-bold text-text-primary">
              {item.title}
            </h2>
            <p className="mt-1 text-xs text-text-muted">{item.summary}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar visualização"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-[var(--theme-border-soft)] bg-[var(--material-control)] text-text-muted transition hover:text-text-primary"
          >
            <X size={17} />
          </button>
        </div>

        <div className="grid max-h-[calc(94vh-92px)] min-h-0 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_360px] lg:overflow-hidden">
          <div className="flex min-h-[320px] items-center justify-center bg-black lg:min-h-[560px]">
            <MediaPreview item={item} />
          </div>

          <aside className="flex min-h-0 flex-col gap-5 border-t border-[var(--color-border)] p-4 lg:overflow-y-auto lg:border-l lg:border-t-0 sm:p-5">
            <div className="flex items-center gap-3">
              {item.patientAvatarUrl ? (
                <img src={item.patientAvatarUrl} alt={item.patientName} className="size-10 rounded-full border border-[var(--theme-border-soft)] object-cover" />
              ) : (
                <div className="grid size-10 place-items-center rounded-full border border-[var(--theme-border-soft)] bg-[var(--material-control)] text-xs font-bold text-text-primary">
                  {initials(item.patientName)}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-text-primary">{item.patientName}</p>
                <p className="text-xs text-text-muted">{formatDateTime(item.createdAt)} · {timeAgo(item.createdAt)}</p>
              </div>
            </div>

            <dl className="space-y-3 text-sm">
              <InfoRow label="Detalhe do envio" value={item.detail} />
              <InfoRow label="Origem" value={item.sourceLabel} />
              <InfoRow label="Tipo de mídia" value={item.mediaKind === 'video' ? 'Vídeo' : 'Foto'} />
              <InfoRow label="Status" value={isUnread ? 'Pendente de revisão' : 'Já lida'} />
            </dl>

            <div className="mt-auto flex flex-col gap-2 sm:flex-row lg:flex-col">
              <button
                type="button"
                onClick={onMarkRead}
                disabled={busy || !isUnread}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[var(--theme-border-soft)] bg-[var(--material-control)] px-4 text-xs font-semibold text-text-muted transition hover:text-text-primary disabled:opacity-45"
              >
                <CheckCheck size={14} />
                {isUnread ? 'Marcar como lida' : 'Notificação lida'}
              </button>
              <Link
                href={item.href}
                onClick={onClose}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-brand-primary px-4 text-xs font-bold text-black"
              >
                <ExternalLink size={14} />
                Ver paciente
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function MediaPreview({ item }: { item: PatientMediaNotification }) {
  if (!item.mediaUrl) {
    return (
      <div className="flex max-w-sm flex-col items-center px-6 text-center text-text-muted">
        <ImageIcon className="size-10 text-text-muted/60" />
        <p className="mt-3 text-sm font-semibold text-text-primary">Mídia sem arquivo disponível</p>
        <p className="mt-1 text-xs leading-relaxed">
          As informações do envio continuam disponíveis ao lado para revisão do especialista.
        </p>
      </div>
    );
  }

  if (item.mediaKind === 'video' && !item.isDemo) {
    return (
      <video
        src={item.mediaUrl}
        controls
        preload="metadata"
        className="max-h-[72vh] w-full bg-black object-contain"
      />
    );
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <img src={item.mediaUrl} alt={item.mediaAlt} className="max-h-[72vh] w-full object-contain" />
      {item.mediaKind === 'video' && (
        <span className="absolute grid size-14 place-items-center rounded-full border border-white/20 bg-black/60 text-white">
          <PlayCircle size={28} />
        </span>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-white/10 pb-3 last:border-b-0">
      <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-text-muted">{label}</dt>
      <dd className="mt-1 text-text-primary">{value}</dd>
    </div>
  );
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'agora';
  if (minutes < 60) return `${minutes}min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

function initials(name: string): string {
  return name.split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'PX';
}
