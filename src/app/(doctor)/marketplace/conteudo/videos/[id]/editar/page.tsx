import Link from 'next/link';
import { requirePortal } from '@/lib/auth/require';
import { getTranslations } from 'next-intl/server';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await requirePortal('doctor');
  const t = await getTranslations('doctor.marketplace.edit_video');
  return (
    <div className="max-w-2xl mx-auto p-6 space-y-4">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      <p className="text-sm text-text-muted">
        {t('description')}
      </p>
      <Link href="/marketplace/conteudo?tab=videos" className="text-brand-primary text-sm underline">
        {t('back')}
      </Link>
    </div>
  );
}
