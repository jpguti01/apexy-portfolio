import { getTranslations } from 'next-intl/server';
import { requirePortal } from '@/lib/auth/require';
import { HormoneCareHub } from '@/components/hormone-care/hormone-care-hub';

export default async function HormoneCarePage() {
  await requirePortal('patient');
  const t = await getTranslations('hormone-care');
  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-8 sm:px-6 lg:px-10 lg:pt-12">
      <header className="mb-9 max-w-3xl">
        <p className="text-[10px] font-semibold uppercase text-brand-primary">{t('page.eyebrow')}</p>
        <h1 className="mt-2 font-syne text-3xl font-extrabold text-text-primary sm:text-4xl">{t('page.title')}</h1>
        <p className="mt-3 text-sm leading-relaxed text-text-muted">{t('page.subtitle')}</p>
      </header>
      <HormoneCareHub mode="patient" />
    </main>
  );
}
