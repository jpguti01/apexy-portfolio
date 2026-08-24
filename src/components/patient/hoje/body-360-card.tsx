'use client'

import { useState } from 'react'
import { Camera, Eye, ImageUp, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { BodyPhotoCaptureModal } from './body-photo-capture-modal'
import { Body360BeforeAfterSlider } from './body-360-before-after-slider'

export interface BodySessionPhoto {
  angle: string
  signed_url: string | null
  taken_at: string
}

export interface BodySession {
  taken_at: string
  photos: BodySessionPhoto[]
  weight_kg: number | null
}

interface Props {
  /** Sessão mais recente (com fotos agrupadas por taken_at) */
  latest: BodySession | null
  /** Sessão anterior pra comparação antes/depois (mesma estrutura, opcional) */
  previous: BodySession | null
}

const ANGLE_ORDER = ['front', 'side', 'back', 'other'] as const
const ANGLE_LABELS: Record<string, string> = {
  front: 'Frente',
  side: 'Lateral',
  back: 'Costas',
  other: 'Outra',
}

function fmtDate(iso: string): string {
  const d = new Date(iso + 'T12:00:00')
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
}

function daysAgo(iso: string): number {
  const today = new Date()
  const taken = new Date(iso + 'T12:00:00')
  return Math.round((today.getTime() - taken.getTime()) / (1000 * 60 * 60 * 24))
}

export function Body360Card({ latest, previous }: Props) {
  const [open, setOpen] = useState(false)
  const [compareMode, setCompareMode] = useState(false)

  const hasLatest = latest && latest.photos.length > 0
  const hasComparison = hasLatest && previous && previous.photos.length > 0
  const showCompare = compareMode && hasComparison

  return (
    <>
      <section className="apex-card p-5">
        <header className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="apex-icon-tile">
              <Camera size={18} className="text-brand-primary" />
            </div>
            <div>
              <p className="label-caps text-text-muted">Visão 360°</p>
              <p className="text-[11.5px] text-text-muted">
                {hasLatest
                  ? `Última sessão · ${fmtDate(latest!.taken_at)} · há ${daysAgo(latest!.taken_at)} ${daysAgo(latest!.taken_at) === 1 ? 'dia' : 'dias'}`
                  : 'Nenhuma sessão ainda'}
              </p>
            </div>
          </div>
          {hasComparison && (
            <button
              onClick={() => setCompareMode((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-syne text-[11px] font-semibold transition-colors ${
                compareMode
                  ? 'border-brand-primary/40 bg-brand-primary/10 text-brand-primary'
                  : 'border-[var(--color-border)] text-text-muted hover:border-brand-primary/30 hover:text-brand-primary'
              }`}
            >
              <Eye size={12} />
              {compareMode ? 'Voltar' : 'Antes/Depois'}
            </button>
          )}
        </header>

        {!hasLatest ? (
          <EmptyState onCapture={() => setOpen(true)} />
        ) : showCompare ? (
          <Body360BeforeAfterSlider before={previous!} after={latest!} />
        ) : (
          <SessionGrid session={latest!} />
        )}

        <footer className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2 font-syne text-xs font-bold text-on-primary transition-opacity hover:opacity-90"
            >
              <ImageUp size={13} />
              {hasLatest ? 'Adicionar fotos' : 'Enviar fotos 360°'}
            </button>
            <button
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--material-control)] px-3.5 py-2 font-syne text-xs font-bold text-text-primary transition-colors hover:border-brand-primary/30 hover:text-brand-primary"
            >
              <Camera size={13} />
              Capturar
            </button>
          </div>
          {hasLatest && (
            <Link
              href="/progresso"
              className="inline-flex items-center gap-1 text-xs font-semibold text-text-muted hover:text-brand-primary"
            >
              Ver evolução completa →
            </Link>
          )}
        </footer>

        {hasLatest && !hasComparison && (
          <div className="mt-3 flex items-start gap-2 rounded-[12px] border border-brand-primary/15 bg-brand-primary/5 px-3 py-2">
            <Sparkles size={12} className="mt-0.5 flex-shrink-0 text-brand-primary" />
            <p className="text-[11px] leading-snug text-text-muted">
              Tire uma nova sessão daqui a 2-4 semanas pra ativar o comparativo
              antes/depois.
            </p>
          </div>
        )}
      </section>

      <BodyPhotoCaptureModal open={open} onClose={() => setOpen(false)} />
    </>
  )
}

function SessionGrid({ session }: { session: BodySession }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {ANGLE_ORDER.map((angle) => {
        const photo = session.photos.find((p) => p.angle === angle)
        return (
          <div
            key={angle}
            className="relative aspect-[3/4] overflow-hidden rounded-[12px] border border-[var(--color-border)] bg-[var(--material-control)]"
          >
            {photo?.signed_url ? (

              <img
                src={photo.signed_url}
                alt={ANGLE_LABELS[angle] ?? angle}
                className="absolute inset-0 h-full w-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-text-faint">
                <Camera size={16} />
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-1">
              <p className="text-[9px] font-bold text-white text-center">
                {ANGLE_LABELS[angle] ?? angle}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function _CompareGrid({ latest, previous }: { latest: BodySession; previous: BodySession }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <CompareColumn label={`Antes · ${fmtDate(previous.taken_at)}`} session={previous} />
        <CompareColumn label={`Depois · ${fmtDate(latest.taken_at)}`} session={latest} />
      </div>
      {latest.weight_kg != null && previous.weight_kg != null && (
        <div className="text-center text-xs text-text-muted">
          {previous.weight_kg.toFixed(1)} kg →{' '}
          <span className="font-bold text-text-primary">{latest.weight_kg.toFixed(1)} kg</span>
          {' · '}
          <span
            className={
              latest.weight_kg < previous.weight_kg
                ? 'text-brand-primary'
                : 'text-[rgb(245_135_74)]'
            }
          >
            {latest.weight_kg > previous.weight_kg ? '+' : ''}
            {(latest.weight_kg - previous.weight_kg).toFixed(1)} kg
          </span>
        </div>
      )}
    </div>
  )
}

function CompareColumn({ label, session }: { label: string; session: BodySession }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted text-center">
        {label}
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {ANGLE_ORDER.slice(0, 4).map((angle) => {
          const photo = session.photos.find((p) => p.angle === angle)
          return (
            <div
              key={angle}
              className="relative aspect-[3/4] overflow-hidden rounded-[10px] border border-[var(--color-border)] bg-[var(--material-control)]"
            >
              {photo?.signed_url ? (

                <img
                  src={photo.signed_url}
                  alt={ANGLE_LABELS[angle] ?? angle}
                  className="absolute inset-0 h-full w-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-text-faint">
                  <Camera size={12} />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function EmptyState({ onCapture }: { onCapture: () => void }) {
  return (
    <div className="rounded-[14px] border border-dashed border-[var(--color-border-mid)] bg-[var(--material-control)] px-4 py-8 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-primary/10 text-brand-primary">
        <ImageUp size={20} />
      </div>
      <p className="font-syne text-sm font-bold text-text-primary">
        Sua primeira sessão 360°
      </p>
      <p className="mt-1 text-xs text-text-muted leading-snug max-w-[280px] mx-auto">
        Envie fotos em alta qualidade ou capture pela camera quando estiver no celular.
        Frente, lateral e costas ficam no historico do especialista.
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <button
          onClick={onCapture}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2 font-syne text-xs font-bold text-on-primary"
        >
          <ImageUp size={13} />
          Enviar fotos
        </button>
        <button
          onClick={onCapture}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--material-control)] px-3.5 py-2 font-syne text-xs font-bold text-text-primary hover:border-brand-primary/30 hover:text-brand-primary"
        >
          <Camera size={13} />
          Capturar agora
        </button>
      </div>
    </div>
  )
}
