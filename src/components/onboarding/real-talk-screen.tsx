'use client';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { Brain, Dumbbell, UserRound } from 'lucide-react';
import { ScreenShell } from './screen-shell';
import { WeightPredictionChart } from './weight-prediction-chart';
import type { NutritionGoal } from './goal-screen';
import type { Goal } from '@/lib/onboarding/weight-prediction';

interface Props {
  nutritionGoal: NutritionGoal;
  currentWeightKg: number;
  targetWeightKg: number;
  targetDate: Date;
  onNext: () => void;
  onBack: () => void;
  stepIndex: number;
  totalSteps: number;
}

function toPredictionGoal(g: NutritionGoal): Goal {
  switch (g) {
    case 'cutting':
      return 'lose_fat';
    case 'bulking':
      return 'gain_muscle';
    case 'maintenance':
      return 'maintain';
    case 'recomposition':
      return 'recomp';
    case 'food_reeducation':
      return 'maintain';
  }
}

const HEADLINE_KEY: Record<NutritionGoal, string> = {
  cutting: 'real_talk.headline_cutting',
  bulking: 'real_talk.headline_bulking',
  maintenance: 'real_talk.headline_maintenance',
  recomposition: 'real_talk.headline_recomposition',
  food_reeducation: 'real_talk.headline_food_reeducation',
};

export function RealTalkScreen({
  nutritionGoal,
  currentWeightKg,
  targetWeightKg,
  targetDate,
  onNext,
  onBack,
  stepIndex,
  totalSteps,
}: Props) {
  const t = useTranslations('onboarding');

  return (
    <ScreenShell
      onBack={onBack}
      stepIndex={stepIndex}
      totalSteps={totalSteps}
      footer={
        <button
          type="button"
          onClick={onNext}
          className="w-full py-4 rounded-cardLg bg-brand-primary text-on-primary font-semibold"
        >
          {t('real_talk.submit')}
        </button>
      }
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="space-y-6"
      >
        <div>
          <p className="label-eyebrow text-text-muted mb-2">{t('real_talk.intro')}</p>
          <h2 className="font-syne text-3xl md:text-4xl font-bold text-text-primary leading-tight">
            {t(HEADLINE_KEY[nutritionGoal])}
          </h2>
          <p className="body text-text-muted mt-3">{t('real_talk.subtitle')}</p>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          <WeightPredictionChart
            currentWeightKg={currentWeightKg}
            targetWeightKg={targetWeightKg}
            targetDate={targetDate}
            goal={toPredictionGoal(nutritionGoal)}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
        >
          <h3 className="font-syne text-xl md:text-2xl font-semibold text-brand-primary mb-3">
            {t('real_talk.support_headline')}
          </h3>
          <div className="space-y-3">
            <SupportRow icon={<UserRound size={18} />} text={t('real_talk.support_specialist')} delay={0.4} />
            <SupportRow icon={<Dumbbell size={18} />} text={t('real_talk.support_personal')} delay={0.5} />
            <SupportRow icon={<Brain size={18} />} text={t('real_talk.support_apex')} delay={0.6} />
          </div>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.75 }}
          className="body-sm text-text-faint italic text-center"
        >
          {t('real_talk.ps')}
        </motion.p>
      </motion.div>
    </ScreenShell>
  );
}

function SupportRow({ icon, text, delay }: { icon: React.ReactNode; text: string; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay }}
      className="flex items-start gap-3 p-3.5 rounded-card border border-border-subtle bg-app-bg2"
    >
      <span className="w-9 h-9 rounded-full bg-brand-primary/15 text-brand-primary flex items-center justify-center flex-shrink-0">
        {icon}
      </span>
      <p className="body text-text-primary flex-1">{text}</p>
    </motion.div>
  );
}
