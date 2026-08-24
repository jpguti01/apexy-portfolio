'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Pencil, ExternalLink, Camera, Loader2, Eye, Link2, Check, Upload, Instagram } from 'lucide-react';
import { useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { TierBadge } from '@/components/tiers/TierBadge';
import { CompletenessTrail } from './completeness-trail';
import { MediaLightbox } from './media-lightbox';
import { useFileDropzone } from './use-file-dropzone';
import type { ComputeLevelResult } from '@/lib/rewards/completion-criteria';
import { usePublicPreview } from './public-preview-provider';
import { buildInstagramProfileHref, normalizeInstagramProfileHandle } from '@/lib/social/instagram-profile';

export interface SettingsHeroProps {
  name: string;
  tagline: string | null;
  photoUrl: string | null;
  coverImageUrl: string | null;
  coverPositionY?: number;
  tier: 'free' | 'pro' | 'master';
  city: string | null;
  yearsExperience: number | null;
  instagramHandle: string | null;
  publicSlug: string | null;
  isListedInMarketplace: boolean;
  completeness: ComputeLevelResult;
}

export function SettingsHero(props: SettingsHeroProps) {
  const t = useTranslations('doctor.settings.hero');
  const router = useRouter();
  const pathname = usePathname();
  const { patch: patchPreview } = usePublicPreview();
  const initial = (props.name?.[0] ?? '?').toUpperCase();
  const canViewPublic = props.isListedInMarketplace && !!props.publicSlug;
  const onIdentityPage = pathname?.startsWith('/preferencias/perfil/identidade');
  const editIdentityHref = onIdentityPage
    ? '#editar-identidade'
    : '/preferencias/perfil/identidade#editar-identidade';
  const instagramHandle = normalizeInstagramProfileHandle(props.instagramHandle);
  const instagramHref = buildInstagramProfileHref(instagramHandle);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [coverLoading, setCoverLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [coverOpen, setCoverOpen] = useState(false);
  const [coverPositionY, setCoverPositionY] = useState(props.coverPositionY ?? 50);
  const [linkCopied, setLinkCopied] = useState(false);

  const photoDrop = useFileDropzone({
    onFile: (f) => void upload('photo', f),
    onError: setError,
  });
  const coverDrop = useFileDropzone({
    onFile: (f) => void upload('cover', f),
    onError: setError,
  });

  async function copyPublicLink() {
    if (!canViewPublic) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = `${origin}/nutricionistas/${props.publicSlug}`;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      setError(t('errors.copy_link'));
    }
  }

  async function upload(kind: 'photo' | 'cover', file: File) {
    setError(null);
    if (kind === 'photo') setPhotoLoading(true);
    else setCoverLoading(true);
    try {
      const fd = new FormData();
      fd.set('file', file);
      const res = await fetch(`/api/doctor-settings/${kind}`, { method: 'POST', body: fd });
      const json = (await res.json().catch(() => ({}))) as { error?: string; url?: string };
      if (!res.ok) throw new Error(json.error ?? t('errors.upload_failed'));
      if (json.url) {
        patchPreview(kind === 'photo' ? { photoUrl: json.url } : { coverImageUrl: json.url });
      }
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errors.upload_failed'));
    } finally {
      setPhotoLoading(false);
      setCoverLoading(false);
    }
  }

  async function saveCoverPositionY(y: number) {
    const res = await fetch('/api/doctor-settings/cover-position', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ y }),
    });
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(json.error ?? t('errors.save_position'));
    }
    setCoverPositionY(y);
    patchPreview({ coverPositionY: y });
    router.refresh();
  }

  function openPhotoLightbox(e: React.MouseEvent) {
    if (!props.photoUrl) {
      photoInputRef.current?.click();
      return;
    }
    e.preventDefault();
    setPhotoOpen(true);
  }

  function openCoverLightbox(e: React.MouseEvent) {
    if (!props.coverImageUrl) {
      coverInputRef.current?.click();
      return;
    }
    e.preventDefault();
    setCoverOpen(true);
  }

  return (
    <>
      <header className="relative rounded-card overflow-hidden border border-[var(--color-border)] bg-surface mb-6">
        <button
          id="capa"
          type="button"
          onClick={openCoverLightbox}
          {...coverDrop.getDropzoneProps()}
          className={`relative block w-full h-[220px] md:h-[220px] sm:h-[120px] group cursor-pointer text-left transition-shadow ${
            coverDrop.isOver ? 'ring-2 ring-brand-primary ring-inset' : ''
          }`}
          aria-label={props.coverImageUrl ? t('cover.view_aria') : t('cover.add_aria')}
        >
          {props.coverImageUrl ? (
            <Image
              src={props.coverImageUrl}
              alt=""
              aria-hidden
              fill
              className="object-cover"
              style={{ objectPosition: `50% ${coverPositionY}%` }}
              priority={false}
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-primary" aria-hidden />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-surface to-transparent" aria-hidden />

          {/* Hint hover */}
          {props.coverImageUrl && !coverDrop.isOver && (
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors grid place-items-center opacity-0 group-hover:opacity-100">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm text-white text-xs font-medium">
                <Eye size={13} /> {t('cover.expand')}
              </span>
            </div>
          )}

          {/* Overlay drop ativo */}
          {coverDrop.isOver && (
            <div className="absolute inset-0 bg-black/55 grid place-items-center pointer-events-none">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-primary text-black text-sm font-semibold">
                <Upload size={15} /> {t('cover.drop_to_replace')}
              </span>
            </div>
          )}

          {/* Botão Trocar/Adicionar capa (stop propagation pra não abrir lightbox) */}
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              coverInputRef.current?.click();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                coverInputRef.current?.click();
              }
            }}
            aria-disabled={coverLoading}
            className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black/55 backdrop-blur-sm text-white text-[11px] font-medium hover:bg-black/70 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {coverLoading ? <Loader2 size={12} className="animate-spin" /> : <Pencil size={12} />}
            {props.coverImageUrl ? t('cover.change') : t('cover.add')}
          </span>
        </button>
        <input
          ref={coverInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload('cover', f);
            e.target.value = '';
          }}
        />

        {/* Bloco identidade — embaixo da capa, sem overlap no nome */}
        <div className="relative px-6 pt-5 pb-5">
          {/* Foto (clicável: expande lightbox; hover mostra câmera; aceita drop) */}
          <button
            id="foto"
            type="button"
            onClick={openPhotoLightbox}
            disabled={photoLoading}
            {...photoDrop.getDropzoneProps()}
            className={`absolute -top-12 left-6 size-24 sm:size-[88px] rounded-full overflow-hidden ring-4 bg-[var(--material-control)] shrink-0 group cursor-pointer shadow-[0_8px_24px_-8px_rgba(0,0,0,0.6)] transition-all ${
              photoDrop.isOver ? 'ring-brand-primary scale-[1.04]' : 'ring-[var(--color-bg)]'
            }`}
            aria-label={props.photoUrl ? t('photo.view_aria') : t('photo.add_aria')}
          >
            {props.photoUrl ? (

              <img src={props.photoUrl} alt={props.name} className="size-full object-cover" />
            ) : (
              <div className="size-full grid place-items-center font-syne text-3xl font-bold text-text-muted">
                {initial}
              </div>
            )}
            <div className={`absolute inset-0 bg-black/55 backdrop-blur-[1px] transition-opacity grid place-items-center text-white ${
              photoDrop.isOver ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}>
              {photoLoading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : photoDrop.isOver ? (
                <Upload size={18} />
              ) : props.photoUrl ? (
                <Eye size={18} />
              ) : (
                <Camera size={18} />
              )}
            </div>
          </button>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload('photo', f);
              e.target.value = '';
            }}
          />

          {/* CTAs flutuantes top-right do bloco */}
          <div className="absolute top-5 right-6 flex gap-2 shrink-0">
            <Link
              href={editIdentityHref}
              scroll={true}
              className="btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <Pencil size={12} /> {t('edit_identity')}
            </Link>
            {canViewPublic && (
              <button
                type="button"
                onClick={copyPublicLink}
                title={linkCopied ? t('copy.copied_title') : t('copy.title')}
                aria-label={linkCopied ? t('copy.copied_aria') : t('copy.aria')}
                className="btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5"
              >
                {linkCopied ? <Check size={12} /> : <Link2 size={12} />}
                {linkCopied ? t('copy.copied') : t('copy.label')}
              </button>
            )}
            <a
              href={canViewPublic ? `/nutricionistas/${props.publicSlug}` : undefined}
              target="_blank"
              rel="noreferrer"
              aria-disabled={!canViewPublic}
              title={canViewPublic ? undefined : t('public_profile.disabled_title')}
              className={`btn-primary w-auto px-3 py-2 text-xs inline-flex items-center gap-1.5 whitespace-nowrap ${
                canViewPublic ? '' : 'pointer-events-none opacity-50'
              }`}
            >
              {t('public_profile.view')} <ExternalLink size={12} />
            </a>
          </div>

          {/* Nome — gigante, abaixo da foto, separado da capa */}
          <div className="pt-16 sm:pt-14">
            <h1 className="font-syne text-[40px] sm:text-[34px] md:text-[56px] font-extrabold leading-[0.95] tracking-tight text-text-primary drop-shadow-[0_0_28px_rgba(var(--color-primary-rgb),0.22)]">
              {props.name || t('fallback_name')}
            </h1>
            {props.tagline && (
              <p className="text-base md:text-[17px] text-text-muted mt-2">{props.tagline}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-1.5">
              <TierBadge tier={props.tier} size="sm" />
              {props.city && <Chip>{props.city}</Chip>}
              {props.yearsExperience != null && props.yearsExperience > 0 && (
                <Chip>{t('years_experience', { count: props.yearsExperience })}</Chip>
              )}
              {instagramHandle && instagramHref && (
                <a
                  href={instagramHref}
                  target="_blank"
                  rel="noreferrer"
                  title={`Abrir Instagram: @${instagramHandle}`}
                  aria-label={`Abrir perfil no Instagram de ${props.name}`}
                  className="group inline-flex items-center gap-1.5 rounded-full border border-[#e1306c]/45 bg-[#e1306c]/10 px-2.5 py-0.5 text-[11px] font-semibold text-text-primary shadow-[0_0_18px_rgba(225,48,108,0.14)] transition-[transform,border-color,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-[#e1306c]/75 hover:bg-[#e1306c]/15 hover:shadow-[0_0_22px_rgba(225,48,108,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e1306c]/55"
                >
                  <Instagram size={12} strokeWidth={2.4} className="text-[#e1306c]" aria-hidden />
                  <span>Instagram</span>
                  <span className="text-text-muted">@{instagramHandle}</span>
                  <ExternalLink size={10} className="text-text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
                </a>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="px-6 pb-2 -mt-1">
            <p className="text-[11px] text-danger">{error}</p>
          </div>
        )}

        <div className="px-6 pb-5 pt-2 border-t border-[var(--color-hairline)]">
          <CompletenessTrail variant="compact" result={props.completeness} />
        </div>
      </header>

      {/* Lightboxes */}
      <MediaLightbox
        variant="photo"
        open={photoOpen}
        onClose={() => setPhotoOpen(false)}
        src={props.photoUrl}
        alt={props.name}
        onRequestChange={() => {
          setPhotoOpen(false);
          photoInputRef.current?.click();
        }}
      />
      <MediaLightbox
        variant="cover"
        open={coverOpen}
        onClose={() => setCoverOpen(false)}
        src={props.coverImageUrl}
        alt={t('cover.alt', { name: props.name })}
        initialPositionY={coverPositionY}
        onSavePositionY={saveCoverPositionY}
        onRequestChange={() => {
          setCoverOpen(false);
          coverInputRef.current?.click();
        }}
      />
    </>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-[var(--material-control)] text-text-muted border border-[var(--color-hairline)]">
      {children}
    </span>
  );
}
