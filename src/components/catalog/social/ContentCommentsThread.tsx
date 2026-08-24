'use client';

import { useMemo, useState, useTransition } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquarePlus, Loader2, Lock } from 'lucide-react';
import { catalogFetch } from '@/lib/catalog/client';
import { cn } from '@/lib/utils';
import { CommentItem, type CommentItemData } from './CommentItem';
import { useAchievements } from '@/components/patient/achievement-provider';

/**
 * Catálogo Fase 2 — thread de comentários.
 *
 * Estados modelados:
 *  - vazio: lista zero, sem cursor → renderiza placeholder.
 *  - posting: form com `useTransition`, otimista (prepend imediato).
 *  - quota exceeded: 402 do servidor → mensagem com `reset_at`.
 *  - loading more: cursor != null + click em "Carregar mais antigos".
 *
 * Nesting: 1 nível só (matches DB CHECK em parent_comment_id). Replies
 * ficam agrupadas embaixo do top-level pai; replies cujo pai não está
 * carregado caem como "órfãs" no fim da lista (ainda visíveis, sem indent).
 */

type CommentNode = CommentItemData;

interface QuotaInfo {
  remaining: number;
  resetAt: string;
}

interface Props {
  contentId: string;
  contentSlug: string;
  initialComments: CommentNode[];
  initialNextCursor: string | null;
  viewerProfileId: string | null;
  isContentCreator: boolean;
  /** false quando anônimo, quota zerada ou flag em modo read-only. */
  canComment: boolean;
  quotaInfo?: QuotaInfo | null;
}

const BODY_MIN = 1;
const BODY_MAX = 1500;

interface ApiCommentResponse {
  comment_id: string;
  error?: string;
  reset_at?: string;
  tokenEarn?: { delta: number; reason_label: string };
}

interface ApiCommentsListResponse {
  comments: CommentNode[];
  next_cursor: string | null;
}

function formatResetTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'horário pendente';
  return d.toLocaleString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function ContentCommentsThread({
  contentId,
  contentSlug,
  initialComments,
  initialNextCursor,
  viewerProfileId,
  isContentCreator,
  canComment,
  quotaInfo,
}: Props) {
  const [comments, setComments] = useState<CommentNode[]>(initialComments);
  const [nextCursor, setNextCursor] = useState<string | null>(initialNextCursor);
  const [body, setBody] = useState('');
  const [submitting, startSubmit] = useTransition();
  const [loadingMore, startLoadMore] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [quotaResetAt, setQuotaResetAt] = useState<string | null>(
    quotaInfo && quotaInfo.remaining <= 0 ? quotaInfo.resetAt : null
  );
  const { notifyToken } = useAchievements();

  // Agrupa replies sob seus pais; órfãs vão pro fim como top-level "soltas"
  // — preferível a esconder porque elas ainda existem no DB e podem ser
  // carregadas depois via "Carregar mais antigos".
  const grouped = useMemo(() => {
    const tops: CommentNode[] = [];
    const repliesByParent = new Map<string, CommentNode[]>();
    for (const c of comments) {
      if (!c.parent_comment_id) {
        tops.push(c);
      } else {
        const arr = repliesByParent.get(c.parent_comment_id) ?? [];
        arr.push(c);
        repliesByParent.set(c.parent_comment_id, arr);
      }
    }
    // Replies em ordem cronológica ascendente embaixo do pai (mais natural pra
    // ler thread); top-level mantém ordem de chegada (newest-first do servidor).
    for (const arr of repliesByParent.values()) {
      arr.sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    }
    const orphans: CommentNode[] = [];
    const topIds = new Set(tops.map((t) => t.id));
    for (const [parentId, arr] of repliesByParent.entries()) {
      if (!topIds.has(parentId)) orphans.push(...arr);
    }
    return { tops, repliesByParent, orphans };
  }, [comments]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = body.trim();
    if (trimmed.length < BODY_MIN || trimmed.length > BODY_MAX) {
      setError('invalid_input');
      return;
    }
    if (!canComment || submitting) return;
    setError(null);

    startSubmit(async () => {
      try {
        const res = await catalogFetch('/api/catalog/comments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content_id: contentId,
            body: trimmed,
            parent_comment_id: null,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as ApiCommentResponse;
        if (!res.ok) {
          if (res.status === 402 && data.reset_at) {
            setQuotaResetAt(data.reset_at);
          }
          setError(data.error ?? 'erro_postar');
          return;
        }
        // Token toast — só dispara quando o servidor sinaliza que creditou.
        if (data.tokenEarn) {
          notifyToken({
            delta: data.tokenEarn.delta,
            reasonLabel: data.tokenEarn.reason_label,
          });
        }
        // Otimista pós-confirmação: prepend com payload local porque a API
        // só devolve o id; assim evitamos uma segunda viagem só pra exibir.
        const optimistic: CommentNode = {
          id: data.comment_id ?? `tmp-${Date.now()}`,
          body: trimmed,
          hidden_at: null,
          created_at: new Date().toISOString(),
          parent_comment_id: null,
          author: {
            profile_id: viewerProfileId ?? '',
            handle: null,
            name: 'Você',
            avatar_url: null,
          },
        };
        setComments((prev) => [optimistic, ...prev]);
        setBody('');
      } catch {
        setError('erro_conexao');
      }
    });
  };

  const handleLoadMore = () => {
    if (!nextCursor || loadingMore) return;
    setError(null);
    startLoadMore(async () => {
      try {
        const params = new URLSearchParams({
          content_id: contentId,
          before_created_at: nextCursor,
        });
        const res = await catalogFetch(`/api/catalog/comments?${params.toString()}`, {
          method: 'GET',
        });
        if (!res.ok) {
          setError('erro_carregar');
          return;
        }
        const data = (await res.json()) as ApiCommentsListResponse;
        setComments((prev) => [...prev, ...data.comments]);
        setNextCursor(data.next_cursor);
      } catch {
        setError('erro_conexao');
      }
    });
  };

  const handleRemoved = (id: string) => {
    setComments((prev) => prev.filter((c) => c.id !== id));
  };

  const handleHidden = (id: string) => {
    setComments((prev) =>
      prev.map((c) =>
        c.id === id && !c.hidden_at
          ? { ...c, hidden_at: new Date().toISOString() }
          : c
      )
    );
  };

  const remaining = body.trim().length;
  const isQuotaBlocked = !!quotaResetAt;
  const showForm = canComment && !isQuotaBlocked;

  return (
    <section
      aria-label="Comentários"
      data-testid="comments-thread"
      data-content-slug={contentSlug}
      data-error={error ?? undefined}
      className="mt-8 px-4 max-w-3xl mx-auto"
    >
      <h2 className="font-syne font-bold text-[15px] text-text-primary mb-3">
        Comentários
      </h2>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-4 p-3 bg-app-bg2 border border-border-subtle rounded-card"
        >
          <label htmlFor="comment-body" className="sr-only">
            Escreva um comentário
          </label>
          <textarea
            id="comment-body"
            name="body"
            value={body}
            onChange={(ev) => setBody(ev.target.value)}
            rows={2}
            maxLength={BODY_MAX}
            placeholder="Adicione um comentário…"
            className="w-full resize-none bg-transparent text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none"
            disabled={submitting}
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span
              className={cn(
                'text-[11px] tabular-nums',
                remaining > BODY_MAX - 50 ? 'text-brand-red' : 'text-text-muted'
              )}
            >
              {remaining}/{BODY_MAX}
            </span>
            <button
              type="submit"
              disabled={submitting || remaining < BODY_MIN}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-brand-primary text-on-primary font-syne font-bold text-[13px] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-app-bg"
            >
              {submitting ? (
                <Loader2 size={14} className="animate-spin" aria-hidden />
              ) : (
                <MessageSquarePlus size={14} aria-hidden />
              )}
              Publicar
            </button>
          </div>
          {error === 'invalid_input' && (
            <p
              role="alert"
              className="mt-2 text-[11px] text-brand-red"
            >
              Comentário inválido (1–{BODY_MAX} caracteres).
            </p>
          )}
        </form>
      )}

      {!canComment && (
        <p
          className="mb-4 p-3 bg-app-bg2 border border-border-subtle rounded-card text-[12px] text-text-muted inline-flex items-center gap-2"
          data-testid="comments-locked"
        >
          <Lock size={14} aria-hidden /> Faça login para comentar.
        </p>
      )}

      {isQuotaBlocked && quotaResetAt && (
        <p
          role="status"
          data-testid="comments-quota"
          className="mb-4 p-3 bg-app-bg2 border border-border-subtle rounded-card text-[12px] text-text-muted"
        >
          Você atingiu o limite diário de comentários. Tente novamente em torno de{' '}
          <strong className="text-text-primary">{formatResetTime(quotaResetAt)}</strong>{' '}
          ou faça upgrade pra continuar.
        </p>
      )}

      {comments.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-text-muted">
          Seja a primeira pessoa a comentar.
        </p>
      ) : (
        <ul className="divide-y divide-border-subtle/50">
          <AnimatePresence initial={false}>
            {grouped.tops.map((top) => (
              <motion.li key={top.id} layout>
                <CommentItem
                  comment={top}
                  viewerProfileId={viewerProfileId}
                  isContentCreator={isContentCreator}
                  onDeleted={handleRemoved}
                  onHidden={handleHidden}
                />
                {grouped.repliesByParent.get(top.id)?.map((reply) => (
                  <CommentItem
                    key={reply.id}
                    comment={reply}
                    viewerProfileId={viewerProfileId}
                    isContentCreator={isContentCreator}
                    isReply
                    onDeleted={handleRemoved}
                    onHidden={handleHidden}
                  />
                ))}
              </motion.li>
            ))}
            {grouped.orphans.map((reply) => (
              <motion.li key={reply.id} layout>
                <CommentItem
                  comment={reply}
                  viewerProfileId={viewerProfileId}
                  isContentCreator={isContentCreator}
                  onDeleted={handleRemoved}
                  onHidden={handleHidden}
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      {nextCursor && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-app-bg2 border border-border-subtle text-[12px] text-text-muted hover:text-text-primary disabled:opacity-50"
            data-testid="comments-load-more"
          >
            {loadingMore && <Loader2 size={14} className="animate-spin" aria-hidden />}
            Carregar mais antigos
          </button>
        </div>
      )}

      {error && error !== 'invalid_input' && (
        <p role="alert" className="mt-3 text-[11px] text-brand-red text-center">
          Não foi possível concluir a ação ({error}). Tente novamente.
        </p>
      )}
    </section>
  );
}
