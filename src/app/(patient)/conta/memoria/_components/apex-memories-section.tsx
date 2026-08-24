'use client';
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  Leaf,
  Loader2,
  Pin,
  RefreshCw,
  Sparkles,
  Target,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { ApexyIconBadge, type ApexyIconTone } from '@/components/brand/apexy-icon-badge';

type ApexMemory = {
  id: string;
  kind: string;
  content: string;
  tags: string[];
  importance: number;
  created_at: string;
};

const KIND_LABELS: Record<string, { label: string }> = {
  preferencia: { label: 'Preferência' },
  contraindicacao: { label: 'Contraindicação' },
  recomendacao_passada: { label: 'Recomendação anterior' },
  observacao_clinica: { label: 'Observação clínica' },
  meta_paciente: { label: 'Meta' },
};

const KIND_ICON_META: Record<string, { icon: LucideIcon; tone: ApexyIconTone }> = {
  preferencia: { icon: Leaf, tone: 'lime' },
  contraindicacao: { icon: AlertTriangle, tone: 'red' },
  recomendacao_passada: { icon: RefreshCw, tone: 'gold' },
  observacao_clinica: { icon: Brain, tone: 'purple' },
  meta_paciente: { icon: Target, tone: 'lime' },
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days < 1) return 'hoje';
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}sem`;
  return new Date(iso).toLocaleDateString('pt-BR');
}

export function ApexMemoriesSection() {
  const [memories, setMemories] = useState<ApexMemory[]>([]);
  const [loading, setLoading] = useState(true);
  const [archiving, setArchiving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/me/memorias')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.memories)) setMemories(data.memories);
      })
      .catch(() => setError('Erro ao carregar memórias'))
      .finally(() => setLoading(false));
  }, []);

  async function archive(id: string) {
    if (!window.confirm('Esquecer essa memória? O Apex não vai lembrar dela em conversas futuras.')) return;
    setArchiving(id);
    setError(null);
    try {
      const res = await fetch(`/api/me/memorias/${id}/archive`, { method: 'POST' });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? 'erro');
      } else {
        setMemories((prev) => prev.filter((m) => m.id !== id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'erro de rede');
    } finally {
      setArchiving(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-text-muted text-xs py-4">
        <Loader2 className="size-3 animate-spin" /> Carregando memórias do Apex...
      </div>
    );
  }

  // Agrupa por kind
  const groups = memories.reduce<Record<string, ApexMemory[]>>((acc, m) => {
    if (!acc[m.kind]) acc[m.kind] = [];
    acc[m.kind].push(m);
    return acc;
  }, {});

  const orderedKinds: string[] = [
    'contraindicacao',
    'meta_paciente',
    'preferencia',
    'observacao_clinica',
    'recomendacao_passada',
  ];

  return (
    <section className="space-y-4 mt-8">
      <header className="space-y-1">
        <h2 className="font-syne text-lg font-bold flex items-center gap-2">
          <Sparkles className="size-4 text-brand-primary" />
          Memórias estruturadas (Apex Onda 3)
        </h2>
        <p className="text-xs text-text-muted">
          Fatos que o Apex extraiu automaticamente das conversas. {memories.length} no total. Use o botão de remover para esquecer um item.
        </p>
      </header>

      {error && (
        <p className="rounded-xl bg-red-400/10 border border-red-400/30 p-3 text-xs text-red-400 inline-flex items-center gap-2">
          <AlertTriangle className="size-4" /> {error}
        </p>
      )}

      {memories.length === 0 ? (
        <div className="rounded-cardLg bg-app-bg2 border border-border-subtle p-4 text-xs text-text-muted">
          O Apex ainda não guardou nada de forma estruturada sobre você. Conversa mais com ele que ele vai aprender.
        </div>
      ) : (
        orderedKinds.map((kind) => {
          const items = groups[kind];
          if (!items || items.length === 0) return null;
          const label = KIND_LABELS[kind] ?? { label: kind };
          const meta = KIND_ICON_META[kind] ?? { icon: Pin, tone: 'slate' as const };
          return (
            <div key={kind} className="space-y-2">
              <h3 className="text-xs uppercase tracking-wider text-text-muted font-semibold inline-flex items-center gap-1.5">
                <ApexyIconBadge icon={meta.icon} tone={meta.tone} size="xs" active />
                {label.label} ({items.length})
              </h3>
              <ul className="space-y-1.5">
                {items.map((m) => {
                  const isArchiving = archiving === m.id;
                  return (
                    <li
                      key={m.id}
                      className="rounded-cardLg bg-app-bg2 border border-border-subtle p-3 flex items-start justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="text-sm text-text-primary leading-relaxed">{m.content}</p>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-text-muted">
                          {m.tags.slice(0, 4).map((tag) => (
                            <span key={tag} className="rounded-full bg-white/5 border border-white/10 px-1.5 py-0.5">
                              {tag}
                            </span>
                          ))}
                          <span>· lembrado há {timeAgo(m.created_at)}</span>
                        </div>
                      </div>
                      <button
                        disabled={isArchiving}
                        onClick={() => archive(m.id)}
                        aria-label="Esquecer esta memória"
                        className="rounded-full p-2 text-text-muted hover:text-red-400 hover:bg-red-400/10 disabled:opacity-40 transition-colors shrink-0"
                      >
                        {isArchiving ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })
      )}
    </section>
  );
}
