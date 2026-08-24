'use client';

import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { ScreenShell } from './screen-shell';
import { Stethoscope, ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface DetectedCondition {
  value: string;
  label: string;
}

interface Props {
  conditions: DetectedCondition[];
  nickname: string;
  onBack: () => void;
  onContinue: () => void;
  continuing?: boolean;
  stepIndex: number;
  totalSteps: number;
}

export function ClinicalRedirectScreen({
  conditions,
  nickname,
  onBack,
  onContinue,
  continuing = false,
  stepIndex,
  totalSteps,
}: Props) {
  const t = useTranslations('onboarding');
  const firstName = nickname.trim() || t('clinical_redirect.fallback_name');

  return (
    <ScreenShell
      title={t('clinical_redirect.title', { name: firstName })}
      subtitle={t('clinical_redirect.subtitle')}
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      footer={
        <div className="space-y-3">
          <button
            type="button"
            onClick={onContinue}
            disabled={continuing}
            className="w-full py-4 rounded-cardLg bg-gradient-to-r from-[#d4f56a] to-[#9cc84a] text-app-bg font-semibold flex items-center justify-between px-5 disabled:cursor-wait disabled:opacity-70"
          >
            <span>{continuing ? t('clinical_redirect.continuing_app') : t('clinical_redirect.continue_app')}</span>
            <ArrowRight size={18} />
          </button>
          <Link
            href="/conta/plano"
            className="w-full py-3.5 rounded-cardLg border border-brand-primary/30 bg-brand-primary/10 text-brand-primary font-semibold flex items-center justify-between px-5"
          >
            <span>{t('clinical_redirect.cta_pro')}</span>
            <ArrowRight size={18} />
          </Link>
          <button
            onClick={onBack}
            className="w-full py-3 text-sm text-text-muted hover:text-text-primary text-center"
          >
            {t('clinical_redirect.review_back')}
          </button>
        </div>
      }
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
        className="space-y-6"
      >
        <div className="flex items-start gap-3 p-4 rounded-cardLg bg-brand-primary/[0.06] border border-brand-primary/20">
          <Stethoscope size={20} className="text-brand-primary flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-text-primary leading-relaxed">
              {conditions.length === 1
                ? t('clinical_redirect.info_singular')
                : t('clinical_redirect.info_plural')}
            </p>
          </div>
        </div>

        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-text-muted mb-2 font-semibold">
            {t('clinical_redirect.detected_label')}
          </p>
          <ul className="space-y-2">
            {conditions.map((c) => (
              <li
                key={c.value}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-cardLg bg-app-bg2 border border-border-subtle"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-brand-primary" />
                <span className="text-sm text-text-primary font-medium">{c.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="text-sm text-text-muted leading-relaxed">
          {t('clinical_redirect.pro_pitch_prefix')}{' '}
          <span className="text-text-primary font-medium">{t('clinical_redirect.pro_pitch_pro')}</span>
          {t('clinical_redirect.pro_pitch_suffix')}
        </div>
      </motion.div>
    </ScreenShell>
  );
}
