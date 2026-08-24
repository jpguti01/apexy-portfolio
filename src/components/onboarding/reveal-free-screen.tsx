'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import {
  ArrowRight,
  CreditCard,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';

interface Props {
  nickname: string;
  validUntil: string | null;
  whatsAppStatus: string | null;
}

type FreeMealKey = 'breakfast' | 'afternoon';
type ProMealKey = 'lunch' | 'dinner';
type BenefitKey = 'personal' | 'apex_unlimited' | 'consultations';

const FREE_MEALS: FreeMealKey[] = ['breakfast', 'afternoon'];
const PRO_LOCKED_MEALS: ProMealKey[] = ['lunch', 'dinner'];
const PRO_BENEFITS: BenefitKey[] = ['personal', 'apex_unlimited', 'consultations'];

function itemDelay(index: number, reduced: boolean) {
  return {
    initial: { opacity: 0, y: reduced ? 0 : 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduced ? 0.12 : 0.3, delay: reduced ? 0 : 0.06 + index * 0.06 },
  };
}

function ApexSignalMark({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`relative inline-grid h-4 w-4 place-items-center ${className}`}
    >
      <span className="absolute h-3.5 w-3.5 rotate-45 rounded-[5px] border border-current opacity-60" />
      <span className="h-1.5 w-1.5 rounded-full bg-current shadow-[0_0_14px_currentColor]" />
    </span>
  );
}

function BenefitGlyph({ index }: { index: number }) {
  const tracks = [
    ['h-2.5', 'h-4', 'h-7'],
    ['h-7', 'h-4', 'h-2.5'],
    ['h-4', 'h-7', 'h-4'],
  ][index % 3];

  return (
    <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full border border-brand-primary/25 bg-brand-primary/10 text-brand-primary shadow-[0_0_24px_rgba(212,245,106,0.12)]">
      <span className="flex h-7 items-end gap-0.5">
        {tracks.map((height, trackIndex) => (
          <span
            key={`${height}-${trackIndex}`}
            className={`w-1.5 rounded-full bg-current ${height}`}
            style={{ opacity: 0.42 + trackIndex * 0.2 }}
          />
        ))}
      </span>
    </span>
  );
}

function PlanPreviewArtwork({
  activeLabel,
  title,
  breakfastLabel,
  snackLabel,
  noChargeLabel,
}: {
  activeLabel: string;
  title: string;
  breakfastLabel: string;
  snackLabel: string;
  noChargeLabel: string;
}) {
  return (
    <div className="relative min-h-[330px] overflow-hidden rounded-[24px] border border-border-subtle bg-app-bg2/70 sm:min-h-[260px]">
      <Image
        src="/visuals/onboarding-plan-ready.webp"
        alt=""
        fill
        sizes="(min-width: 768px) 720px, 100vw"
        className="object-cover"
        priority={false}
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,7,12,0.88)_0%,rgba(5,7,12,0.44)_48%,rgba(5,7,12,0.2)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_24%_28%,rgba(212,245,106,0.22),transparent_36%)]" />

      <div className="relative z-10 flex min-h-[330px] flex-col justify-between gap-6 p-5 sm:min-h-[260px]">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-primary/30 bg-black/45 px-3 py-1 text-xs font-bold text-brand-primary backdrop-blur">
            <ApexSignalMark />
            {activeLabel}
          </div>
          <div className="max-w-sm text-xl font-bold leading-tight text-text-primary sm:text-2xl">
            {title}
          </div>
        </div>
        <div className="grid max-w-md gap-2 text-xs font-semibold text-text-muted sm:grid-cols-3">
          <div className="rounded-full border border-white/10 bg-black/45 px-3 py-2 backdrop-blur">{breakfastLabel}</div>
          <div className="rounded-full border border-white/10 bg-black/45 px-3 py-2 backdrop-blur">{snackLabel}</div>
          <div className="rounded-full border border-brand-primary/35 bg-brand-primary/15 px-3 py-2 text-text-primary backdrop-blur">
            {noChargeLabel}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RevealFreeScreen({ nickname, validUntil, whatsAppStatus }: Props) {
  const t = useTranslations('onboarding');
  const reduced = Boolean(useReducedMotion());
  const trimmed = nickname.trim();
  const headerText = trimmed
    ? t('reveal_free.header_with_name', { name: trimmed })
    : t('reveal_free.header_without_name');
  const deliveryText = whatsAppStatus === 'sent'
    ? t('reveal_free.whatsapp_sent')
    : whatsAppStatus === 'partial'
      ? t('reveal_free.whatsapp_partial')
      : whatsAppStatus === 'skipped_no_consent' || whatsAppStatus === 'skipped_no_phone'
        ? t('reveal_free.whatsapp_skipped')
        : whatsAppStatus === 'failed'
          ? t('reveal_free.whatsapp_failed')
          : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col overflow-hidden px-5 py-7"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(circle_at_46%_0%,rgba(212,245,106,0.2),transparent_50%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.18] [background-image:linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:42px_42px]" />

      <div className="relative z-10 grid flex-1 gap-5 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-start">
        <main className="space-y-5">
          <motion.header {...itemDelay(0, reduced)} className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-primary/35 bg-brand-primary/10 px-3 py-1 text-xs font-bold text-brand-primary">
              <ApexSignalMark />
              {t('reveal_free.badge')}
            </div>
            <h1 className="heading-card mb-2 text-3xl md:text-5xl">{headerText}</h1>
            <p className="body max-w-xl text-text-muted">{t('reveal_free.intro')}</p>
            {(validUntil || deliveryText) && (
              <p className="body-sm mt-2 max-w-xl text-text-muted">
                {validUntil ? t('reveal_free.valid_until', { date: new Date(`${validUntil}T12:00:00`).toLocaleDateString() }) : ''}
                {validUntil && deliveryText ? ' · ' : ''}
                {deliveryText}
              </p>
            )}
          </motion.header>

          <motion.section {...itemDelay(1, reduced)}>
            <PlanPreviewArtwork
              activeLabel={t('reveal_free.visual_active')}
              title={t('reveal_free.visual_title')}
              breakfastLabel={t('reveal_free.visual_breakfast')}
              snackLabel={t('reveal_free.visual_snack')}
              noChargeLabel={t('reveal_free.visual_no_charge')}
            />
          </motion.section>

          <motion.section {...itemDelay(2, reduced)} className="grid gap-3 md:grid-cols-2">
            <div className="rounded-[24px] border border-border-subtle bg-app-bg2/70 p-4">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-primary">
                <ApexSignalMark />
                {t('reveal_free.free_section_label')}
              </div>
              <div className="grid gap-2">
                {FREE_MEALS.map((mealKey, index) => (
                  <motion.div
                    key={mealKey}
                    {...itemDelay(index + 3, reduced)}
                    className="rounded-[18px] border border-white/10 bg-black/22 p-3"
                  >
                    <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                      {t(`reveal_free.free_meals.${mealKey}_title`)}
                    </div>
                    <div className="text-sm font-semibold text-text-primary">
                      {t(`reveal_free.free_meals.${mealKey}_meals`)}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="rounded-[24px] border border-brand-primary/25 bg-[linear-gradient(180deg,rgba(212,245,106,0.1),rgba(156,200,74,0.035))] p-4">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-primary">
                <LockKeyhole size={15} aria-hidden />
                {t('reveal_free.pro_section_label')}
              </div>
              <div className="grid gap-2">
                {PRO_LOCKED_MEALS.map((mealKey, index) => {
                  const title = t(`reveal_free.pro_meals.${mealKey}_title`);
                  return (
                    <Link
                      key={mealKey}
                      href="/plano-profissional?upgrade=pro#planos"
                      aria-label={t('reveal_free.pro_meal_aria', { title })}
                      className="group rounded-[18px] border border-brand-primary/25 bg-black/24 p-3 transition hover:border-brand-primary/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                    >
                      <motion.div {...itemDelay(index + 5, reduced)} className="flex items-start justify-between gap-3">
                        <div>
                          <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                            {title}
                          </div>
                          <div className="text-sm font-semibold text-text-primary">
                            {t(`reveal_free.pro_meals.${mealKey}_promise`)}
                          </div>
                        </div>
                        <LockKeyhole
                          size={16}
                          className="mt-0.5 flex-shrink-0 text-brand-primary transition-transform group-hover:-rotate-12"
                          aria-hidden
                        />
                      </motion.div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </motion.section>
        </main>

        <motion.aside
          {...itemDelay(3, reduced)}
          className="rounded-[30px] border border-border-subtle bg-[linear-gradient(180deg,rgba(255,255,255,0.075),rgba(255,255,255,0.025))] p-4 shadow-[0_24px_80px_rgba(0,0,0,0.34)] lg:sticky lg:top-6"
        >
          <div className="mb-4 rounded-[22px] border border-brand-primary/25 bg-brand-primary/10 p-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-brand-primary">
              {t('reveal_free.decision_label')}
            </p>
            <h2 className="text-xl font-bold leading-tight text-text-primary">
              {t('reveal_free.decision_title')}
            </h2>
            <p className="mt-2 text-sm text-text-muted">
              {t('reveal_free.decision_body')}
            </p>
          </div>

          <div className="space-y-2">
            {PRO_BENEFITS.map((benefit, index) => (
              <motion.div
                key={benefit}
                {...itemDelay(index + 6, reduced)}
                className="flex items-center gap-3 rounded-[18px] border border-border-subtle bg-black/22 px-3 py-3"
              >
                <BenefitGlyph index={index} />
                <span className="text-sm text-text-muted">{t(`reveal_free.benefits.${benefit}`)}</span>
              </motion.div>
            ))}
          </div>

          <motion.div {...itemDelay(9, reduced)} className="mt-5 space-y-3">
            <Link
              href="/plano-profissional?upgrade=pro#planos"
              className="flex min-h-14 w-full items-center justify-between gap-3 rounded-[20px] bg-gradient-to-r from-[#d4f56a] to-[#9cc84a] px-5 py-4 text-base font-bold text-app-bg shadow-[0_18px_40px_rgba(212,245,106,0.24)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              <span>{t('reveal_free.unlock_pro')}</span>
              <ArrowRight size={19} aria-hidden />
            </Link>

            <Link
              href="/hoje?tour=1"
              className="flex min-h-14 w-full items-center justify-between gap-3 rounded-[20px] border border-white/20 bg-black/30 px-5 py-4 text-base font-bold text-text-primary transition hover:border-brand-primary/55 hover:bg-brand-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              <span>{t('reveal_free.continue_free')}</span>
              <ShieldCheck size={19} className="text-brand-primary" aria-hidden />
            </Link>

            <div className="flex items-center justify-center gap-2 text-center text-xs font-medium text-text-muted">
              <CreditCard size={14} aria-hidden />
              {t('reveal_free.continue_free_note')}
            </div>
          </motion.div>
        </motion.aside>
      </div>
    </motion.div>
  );
}
