'use client';

import { useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { Check, Crown, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { ScreenShell } from './screen-shell';
import { cn } from '@/lib/utils';

export type Tier = 'free' | 'pro' | 'master';
export type BillingCycle = 'monthly' | 'annual';

interface PlanInfo {
  tier: Tier;
  name: string;
  badgeKey?: 'most_chosen' | 'one_to_one';
  icon: React.ReactNode;
  highlight: boolean;
  pricing: Record<BillingCycle, { amount: number; perMonth: number; discountLabel?: string } | null>;
  perkCount: number;
  rgb: string;
}

const PLANS: PlanInfo[] = [
  {
    tier: 'free',
    name: 'Free',
    icon: <Sparkles size={17} />,
    highlight: false,
    pricing: {
      monthly: { amount: 0, perMonth: 0 },
      annual: { amount: 0, perMonth: 0 },
    },
    perkCount: 3,
    rgb: '212 245 106',
  },
  {
    tier: 'pro',
    name: 'Pro',
    badgeKey: 'most_chosen',
    icon: <Star size={17} />,
    highlight: true,
    pricing: {
      monthly: { amount: 149, perMonth: 149 },
      annual: { amount: 1490, perMonth: 124.17, discountLabel: '17% off' },
    },
    perkCount: 5,
    rgb: '245 135 74',
  },
  {
    tier: 'master',
    name: 'Master Duo',
    badgeKey: 'one_to_one',
    icon: <Crown size={17} />,
    highlight: false,
    pricing: {
      monthly: { amount: 299, perMonth: 299 },
      annual: { amount: 2990, perMonth: 249.17, discountLabel: '17% off' },
    },
    perkCount: 5,
    rgb: '168 85 247',
  },
];

interface Props {
  initialTier: Tier;
  onAccept: (chosenTier: Tier, cycle: BillingCycle) => void;
  onBack: () => void;
  stepIndex: number;
  totalSteps: number;
}

export function PlansScreen({ initialTier, onAccept, onBack, stepIndex, totalSteps }: Props) {
  const t = useTranslations('onboarding');
  const format = useFormatter();
  const [tier, setTier] = useState<Tier>(initialTier === 'free' ? 'pro' : initialTier);
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [accepted, setAccepted] = useState(false);

  const selectedPlan = PLANS.find((p) => p.tier === tier) ?? PLANS[0];
  const ctaLabel = tier === 'free'
    ? t('plans.submit_free')
    : t('plans.submit_paid', { plan: selectedPlan.name });

  function brl(value: number): string {
    return format.number(value, {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    });
  }

  return (
    <ScreenShell
      title={t('plans.title')}
      subtitle={t('plans.subtitle')}
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      size="wide"
      footer={
        <button
          type="button"
          onClick={() => onAccept(tier, cycle)}
          disabled={!accepted}
          className="btn-primary"
        >
          {ctaLabel}
        </button>
      }
    >
      <div className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-[28px] border border-border-subtle bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.13),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.055),rgba(255,255,255,0.015))] p-4 md:p-6">
        <div className="pointer-events-none absolute inset-0 opacity-45 [background-image:radial-gradient(circle,rgba(255,255,255,0.34)_1px,transparent_1px)] [background-size:34px_34px]" />

        <div className="relative z-10 mb-6 flex justify-center">
          <div className="inline-flex rounded-full border border-border-subtle bg-black/35 p-1 backdrop-blur">
            {(['monthly', 'annual'] as BillingCycle[]).map((cycleOption) => (
              <button
                key={cycleOption}
                type="button"
                onClick={() => setCycle(cycleOption)}
                className={cn(
                  'min-w-24 rounded-full px-4 py-2 text-sm font-semibold transition-all',
                  cycle === cycleOption
                    ? 'bg-white text-black shadow-[0_0_26px_rgba(255,255,255,0.18)]'
                    : 'text-text-muted hover:text-text-primary'
                )}
              >
                {t(`plans.cycles.${cycleOption}`)}
                {cycleOption === 'annual' && (
                  <span className="ml-1 text-[10px] font-bold text-brand-primary">{t('plans.annual_discount_badge')}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="relative z-10 grid gap-3 md:grid-cols-3">
          {PLANS.map((plan) => {
            const active = tier === plan.tier;
            const pricing = plan.pricing[cycle];
            if (!pricing) return null;
            const isFree = plan.tier === 'free';

            return (
              <button
                key={plan.tier}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTier(plan.tier)}
                className={cn(
                  'group flex min-h-[330px] w-full flex-col rounded-[24px] border p-4 text-left transition-all',
                  active
                    ? 'bg-white/[0.075] shadow-[0_28px_70px_rgba(0,0,0,0.35)]'
                    : 'border-border-subtle bg-black/28 hover:border-white/25',
                )}
                style={{
                  borderColor: active || plan.highlight ? `rgb(${plan.rgb} / ${active ? 0.72 : 0.35})` : undefined,
                  boxShadow: active ? `0 0 34px -18px rgb(${plan.rgb} / 0.85)` : undefined,
                }}
              >
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-full border',
                        active
                          ? 'border-white/15 bg-white/10'
                          : 'border-border-subtle bg-white/6 text-text-muted'
                      )}
                      style={active ? { color: `rgb(${plan.rgb})` } : undefined}
                    >
                      {plan.icon}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xl font-bold text-text-primary">{plan.name}</span>
                        {plan.badgeKey && (
                          <span
                            className={cn(
                              'rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em]',
                              'text-on-primary'
                            )}
                            style={{ background: `rgb(${plan.rgb})` }}
                          >
                            {t(`plans.badges.${plan.badgeKey}`)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {active && <ShieldCheck size={18} style={{ color: `rgb(${plan.rgb})` }} />}
                </div>

                <div className="mb-5">
                  {isFree ? (
                    <div className="text-3xl font-bold text-text-primary">{t('plans.free_label')}</div>
                  ) : (
                    <>
                      <div className="text-3xl font-bold leading-none text-text-primary numeric">
                        {brl(pricing.perMonth)}
                        <span className="text-sm font-normal text-text-muted">{t('plans.per_month')}</span>
                      </div>
                      {cycle === 'annual' && (
                        <div className="mt-2 text-xs text-text-muted">
                          {t('plans.billed_annual', { amount: brl(pricing.amount) })}
                        </div>
                      )}
                      {pricing.discountLabel && (
                        <div className="mt-1 text-xs font-semibold" style={{ color: `rgb(${plan.rgb})` }}>
                          {pricing.discountLabel}
                        </div>
                      )}
                    </>
                  )}
                </div>

                <ul className="mt-auto space-y-2">
                  {Array.from({ length: plan.perkCount }, (_, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-text-muted">
                      <Check
                        size={15}
                        className="mt-0.5 flex-shrink-0"
                        style={{ color: active ? `rgb(${plan.rgb})` : undefined }}
                      />
                      <span>{t(`plans.perks.${plan.tier}_${i}`)}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>
      </div>

      <label className="mx-auto mt-4 flex max-w-3xl cursor-pointer items-start gap-3 rounded-cardLg border border-border-subtle bg-app-bg2/60 p-4">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(e) => setAccepted(e.target.checked)}
          className="mt-1 h-4 w-4 accent-brand-primary"
        />
        <span className="text-xs leading-relaxed text-text-muted">
          {t('plans.agree')}
        </span>
      </label>
    </ScreenShell>
  );
}
