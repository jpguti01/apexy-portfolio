import { requirePortal } from '@/lib/auth/require';
import { StudioVideoUploadClient } from './studio-video-upload-client';
import { getTranslations } from 'next-intl/server';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ topic?: string; angle?: string; hashtags?: string; source?: string; platforms?: string }>;
}

export default async function Page({ searchParams }: PageProps) {
  await requirePortal('doctor');
  const t = await getTranslations('doctor.marketplace.new_content.video');
  const params = await searchParams;
  const topic = cleanParam(params.topic);
  const angle = cleanParam(params.angle, 1800);
  const hashtags = cleanParam(params.hashtags);
  const source = cleanParam(params.source);
  const platforms = cleanParam(params.platforms);

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      <p className="text-sm text-text-muted">
        {t('description')}
      </p>
      {source === 'apex-studio' && (
        <div className="rounded-xl border border-brand-primary/40 bg-brand-primary-soft-15 p-3 text-sm text-text-primary">
          <p className="font-semibold">{t('studio_package_title')}</p>
          <p className="mt-1 text-xs text-text-muted">
            {t('studio_package_body')}
          </p>
          {platforms && (
            <p className="mt-2 text-xs font-semibold text-brand-primary">
              {t('export_ready', { platforms: platforms.split(',').join(' + ') })}
            </p>
          )}
        </div>
      )}
      <StudioVideoUploadClient initialTitle={topic} initialDescription={angle} initialHashtags={hashtags} />
    </div>
  );
}

function cleanParam(value: string | undefined, maxLength = 240): string {
  return (value ?? '').trim().slice(0, maxLength);
}
