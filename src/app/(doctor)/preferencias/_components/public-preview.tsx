'use client';

import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import Image from 'next/image';
import { usePublicPreview } from './public-preview-provider';
import { track } from '@/lib/analytics/track';

export function PublicPreview() {
  const { state } = usePublicPreview();
  const [variant, setVariant] = useState<'card' | 'full'>('card');

  const initial = (state.name?.[0] ?? '?').toUpperCase();
  const canOpen = state.isListedInMarketplace && !!state.publicSlug;

  return (
    <aside className="hidden lg:flex flex-col gap-3 sticky top-6 self-start w-[380px] shrink-0">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] uppercase tracking-wider text-text-faint">Preview público</p>
        <div className="flex gap-1 text-[11px]">
          <button
            onClick={() => { setVariant('card'); track({ type: 'settings_public_preview_toggled', variant: 'card' }); }}
            className={`px-2 py-0.5 rounded-full transition-colors ${
              variant === 'card'
                ? 'bg-[var(--material-active)] text-text-primary'
                : 'text-text-muted hover:bg-[var(--material-control)]'
            }`}
          >
            Cartão
          </button>
          <button
            onClick={() => { setVariant('full'); track({ type: 'settings_public_preview_toggled', variant: 'full' }); }}
            className={`px-2 py-0.5 rounded-full transition-colors ${
              variant === 'full'
                ? 'bg-[var(--material-active)] text-text-primary'
                : 'text-text-muted hover:bg-[var(--material-control)]'
            }`}
          >
            Perfil completo
          </button>
        </div>
      </div>

      <div className="bg-surface border border-[var(--color-border)] rounded-card overflow-hidden">
        {variant === 'card' ? (
          <CardPreview state={state} initial={initial} />
        ) : (
          <FullPreview state={state} initial={initial} />
        )}
      </div>

      {canOpen ? (
        <a
          href={`/nutricionistas/${state.publicSlug}`}
          target="_blank"
          rel="noreferrer"
          className="text-[11px] text-text-muted hover:text-text-primary inline-flex items-center gap-1 self-end"
        >
          Abrir no marketplace <ExternalLink size={11} />
        </a>
      ) : (
        <p className="text-[11px] text-text-faint self-end">
          Ative seu perfil público pra liberar este link
        </p>
      )}
    </aside>
  );
}

function CardPreview({
  state,
  initial,
}: {
  state: ReturnType<typeof usePublicPreview>['state'];
  initial: string;
}) {
  const photoY = state.coverPositionY ?? 50;
  return (
    <article>
      {/* Mini-cover horizontal (2:1) — dá identidade visual ao card */}
      <div className="relative w-full" style={{ aspectRatio: '2 / 1' }}>
        {state.coverImageUrl ? (
          <Image
            src={state.coverImageUrl}
            alt=""
            aria-hidden
            fill
            className="object-cover"
            style={{ objectPosition: `50% ${photoY}%` }}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-primary" aria-hidden />
        )}
        <div
          className="absolute inset-0 pointer-events-none"
          aria-hidden
          style={{
            backgroundImage:
              'linear-gradient(180deg, transparent 0%, transparent 55%, rgba(0,0,0,0.55) 100%)',
          }}
        />
      </div>

      <div className="relative px-4 pb-4">
        {/* Avatar overlapping cover */}
        <div className="absolute -top-7 left-4">
          <div className="size-14 rounded-full overflow-hidden ring-[3px] ring-surface bg-[var(--material-control)] shadow-[0_6px_18px_-6px_rgba(0,0,0,0.55)]">
            {state.photoUrl ? (

              <img src={state.photoUrl} alt={state.name} className="size-full object-cover" />
            ) : (
              <div className="size-full grid place-items-center font-syne text-xl font-bold text-text-muted">
                {initial}
              </div>
            )}
          </div>
        </div>

        <div className="pt-9">
          <h3 className="font-syne text-[17px] font-extrabold text-text-primary leading-tight truncate">
            {state.name}
          </h3>
          {state.tagline && (
            <p className="text-[12px] text-text-muted mt-1 truncate">{state.tagline}</p>
          )}

          {(state.city || (state.yearsExperience != null && state.yearsExperience > 0)) && (
            <div className="mt-2 flex flex-wrap gap-1">
              {state.city && <PreviewChip>{state.city}</PreviewChip>}
              {state.yearsExperience != null && state.yearsExperience > 0 && (
                <PreviewChip>
                  {state.yearsExperience} {state.yearsExperience === 1 ? 'ano' : 'anos'}
                </PreviewChip>
              )}
            </div>
          )}

          {state.pricePrimeiraConsulta != null && (
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-[10px] uppercase tracking-widest text-text-faint">A partir de</span>
              <span className="font-syne text-sm font-bold text-text-primary tabular-nums">
                R$ {state.pricePrimeiraConsulta.toFixed(0)}
              </span>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function FullPreview({
  state,
  initial,
}: {
  state: ReturnType<typeof usePublicPreview>['state'];
  initial: string;
}) {
  const photoY = state.coverPositionY ?? 50;
  return (
    <article>
      {/* Cover 3:1 — proporção real igual à hero, sem overlap conflitando com a foto */}
      <div className="relative w-full" style={{ aspectRatio: '3 / 1' }}>
        {state.coverImageUrl ? (
          <Image
            src={state.coverImageUrl}
            alt=""
            aria-hidden
            fill
            className="object-cover"
            style={{ objectPosition: `50% ${photoY}%` }}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-primary" aria-hidden />
        )}
        <div
          className="absolute inset-0 pointer-events-none"
          aria-hidden
          style={{
            backgroundImage:
              'linear-gradient(180deg, transparent 0%, transparent 60%, rgba(0,0,0,0.45) 100%)',
          }}
        />
      </div>

      {/* Foto sobrepõe via posição absoluta, com ring forte pra punch-through limpo */}
      <div className="relative px-4 pb-4">
        <div className="absolute -top-10 left-4">
          <div className="size-20 rounded-full overflow-hidden ring-[3px] ring-surface bg-[var(--material-control)] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.55)]">
            {state.photoUrl ? (

              <img src={state.photoUrl} alt={state.name} className="size-full object-cover" />
            ) : (
              <div className="size-full grid place-items-center font-syne text-2xl font-bold text-text-muted">
                {initial}
              </div>
            )}
          </div>
        </div>

        {/* Espaço pra acomodar metade da foto, depois texto */}
        <div className="pt-12">
          <h3 className="font-syne text-[19px] font-extrabold text-text-primary leading-tight">
            {state.name}
          </h3>
          {state.tagline && (
            <p className="text-[12px] text-text-muted mt-1">{state.tagline}</p>
          )}

          {/* Meta chips compactos */}
          {(state.city || (state.yearsExperience != null && state.yearsExperience > 0)) && (
            <div className="mt-2 flex flex-wrap gap-1">
              {state.city && <PreviewChip>{state.city}</PreviewChip>}
              {state.yearsExperience != null && state.yearsExperience > 0 && (
                <PreviewChip>
                  {state.yearsExperience} {state.yearsExperience === 1 ? 'ano' : 'anos'}
                </PreviewChip>
              )}
            </div>
          )}

          {state.bio && (
            <p className="text-[12px] text-text-muted mt-3 line-clamp-3 leading-relaxed">
              {state.bio}
            </p>
          )}

          {state.pricePrimeiraConsulta != null && (
            <div className="mt-3 pt-3 border-t border-[var(--color-hairline)]">
              <p className="text-[10px] uppercase tracking-widest text-text-faint">A partir de</p>
              <p className="text-base font-syne font-bold text-text-primary mt-0.5">
                R$ {state.pricePrimeiraConsulta.toFixed(0)}
                <span className="text-[11px] font-normal text-text-muted ml-1">/ consulta</span>
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function PreviewChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] bg-[var(--material-control)] text-text-muted border border-[var(--color-hairline)]">
      {children}
    </span>
  );
}
