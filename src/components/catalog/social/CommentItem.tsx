'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { motion } from 'framer-motion';
import { EyeOff, Trash2 } from 'lucide-react';
import { catalogFetch } from '@/lib/catalog/client';
import { cn } from '@/lib/utils';

/**
 * Catálogo Fase 2 — item de comentário.
 *
 * Responsabilidades:
 *  - Renderizar autor (avatar, handle, nome) + body + timestamp relativo.
 *  - Expor ação "Excluir" só quando o viewer é o autor.
 *  - Expor ação "Ocultar" só quando o viewer é o criador do conteúdo
 *    e o comentário ainda não está oculto, e não é do próprio criador
 *    (auto-ocultar não faz sentido — autor usa "Excluir").
 *  - Mostrar estado oculto quando `hidden_at` está populado (visível só pra
 *    autor + criador via RLS; estética de "comentário oculto").
 *
 * As mutações são chamadas direto pelas APIs do Lote C; otimismo aqui é
 * "remover do DOM imediatamente" — o thread parent já refila a lista quando
 * o callback `onDeleted` / `onHidden` dispara.
 */
export interface CommentItemAuthor {
  profile_id: string;
  handle: string | null;
  name: string;
  avatar_url: string | null;
}

export interface CommentItemData {
  id: string;
  body: string;
  hidden_at: string | null;
  created_at: string;
  parent_comment_id: string | null;
  author: CommentItemAuthor;
}

interface Props {
  comment: CommentItemData;
  viewerProfileId: string | null;
  isContentCreator: boolean;
  /** Indenta visualmente respostas (parent_comment_id != null). */
  isReply?: boolean;
  onDeleted?: (id: string) => void;
  onHidden?: (id: string) => void;
}

/**
 * Formata timestamp absoluto em rótulo curto pt-BR ("agora", "5m", "2h",
 * "3d", "12/04"). Implementação inline evita dependência de uma date-fns
 * locale só por isso e é determinística para testes.
 */
function formatRelative(iso: string, now: Date = new Date()): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const diff = Math.max(0, now.getTime() - t);
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'agora';
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d`;
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function CommentItem({
  comment,
  viewerProfileId,
  isContentCreator,
  isReply,
  onDeleted,
  onHidden,
}: Props) {
  const [removed, setRemoved] = useState(false);
  const [hiddenLocal, setHiddenLocal] = useState<string | null>(comment.hidden_at);
  const [pendingDelete, startDelete] = useTransition();
  const [pendingHide, startHide] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Otimista: já removemos do DOM antes do round-trip; reverter aqui é raro
  // o suficiente que preferimos uma mensagem clara via toast no parent.
  if (removed) return null;

  const isOwn = viewerProfileId === comment.author.profile_id;
  const canDelete = isOwn;
  const canHide = isContentCreator && !isOwn && !hiddenLocal;
  const isHidden = !!hiddenLocal;

  const handleDelete = () => {
    if (pendingDelete) return;
    setError(null);
    setRemoved(true);
    startDelete(async () => {
      try {
        const res = await catalogFetch(
          `/api/catalog/comments?id=${encodeURIComponent(comment.id)}`,
          { method: 'DELETE' }
        );
        if (!res.ok) {
          setRemoved(false);
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          setError(data.error ?? 'erro_excluir');
          return;
        }
        onDeleted?.(comment.id);
      } catch {
        setRemoved(false);
        setError('erro_conexao');
      }
    });
  };

  const handleHide = () => {
    if (pendingHide) return;
    setError(null);
    const previous = hiddenLocal;
    const optimistic = new Date().toISOString();
    setHiddenLocal(optimistic);
    startHide(async () => {
      try {
        const res = await catalogFetch('/api/catalog/comments/hide', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ comment_id: comment.id }),
        });
        if (!res.ok) {
          setHiddenLocal(previous);
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          setError(data.error ?? 'erro_ocultar');
          return;
        }
        onHidden?.(comment.id);
      } catch {
        setHiddenLocal(previous);
        setError('erro_conexao');
      }
    });
  };

  const handleLabel = comment.author.handle
    ? `@${comment.author.handle}`
    : comment.author.name || 'usuário';

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.18 }}
      data-testid="comment-item"
      data-error={error ?? undefined}
      className={cn(
        'flex gap-3 py-3',
        isReply && 'pl-9 md:pl-12',
        isHidden && 'opacity-60'
      )}
    >
      <div className="flex-shrink-0">
        {comment.author.avatar_url ? (
          <Image
            src={comment.author.avatar_url}
            alt=""
            width={32}
            height={32}
            className="w-8 h-8 rounded-full object-cover bg-app-bg2"
          />
        ) : (
          <div
            aria-hidden
            className="w-8 h-8 rounded-full bg-app-bg2 border border-border-subtle text-text-muted text-[12px] font-syne font-bold flex items-center justify-center"
          >
            {(comment.author.name || comment.author.handle || '?').slice(0, 1).toUpperCase()}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 flex-wrap">
          {comment.author.handle ? (
            <Link
              href={`/@${comment.author.handle}`}
              className="text-[13px] font-syne font-semibold text-text-primary hover:text-brand-primary transition-colors"
            >
              {handleLabel}
            </Link>
          ) : (
            <span className="text-[13px] font-syne font-semibold text-text-primary">
              {comment.author.name || 'Usuário'}
            </span>
          )}
          <time
            dateTime={comment.created_at}
            className="text-[11px] text-text-muted tabular-nums"
          >
            {formatRelative(comment.created_at)}
          </time>
          {isHidden && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-app-bg3 border border-border-subtle text-[10px] text-text-muted">
              <EyeOff size={10} aria-hidden /> oculto
            </span>
          )}
        </div>

        <p className="mt-1 text-[14px] text-text-primary/95 whitespace-pre-wrap break-words leading-relaxed">
          {comment.body}
        </p>

        {(canDelete || canHide) && (
          <div className="mt-2 flex items-center gap-3">
            {canDelete && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={pendingDelete}
                aria-label="Excluir comentário"
                className="inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-brand-red transition-colors disabled:opacity-50"
              >
                <Trash2 size={12} aria-hidden /> Excluir
              </button>
            )}
            {canHide && (
              <button
                type="button"
                onClick={handleHide}
                disabled={pendingHide}
                aria-label="Ocultar comentário"
                className="inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-text-primary transition-colors disabled:opacity-50"
              >
                <EyeOff size={12} aria-hidden /> Ocultar
              </button>
            )}
          </div>
        )}
      </div>
    </motion.article>
  );
}
