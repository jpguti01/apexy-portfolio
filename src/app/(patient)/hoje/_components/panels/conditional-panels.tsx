import { RegenReminderBanner } from '@/components/patient/menu/regen-reminder-banner'
import { ReviewPromptCard } from '@/components/patient/review-prompt-card'
import { SecondaryPanel } from './secondary-panel'
import type { MilestoneProgress } from '@/lib/tokens/progress'

interface Props {
  tier: 'free' | 'pro' | 'master'
  lastNutritionRegenAt: string | null
  lastWorkoutRegenAt: string | null
  milestoneProgresses: MilestoneProgress[]
  reviewPrompt: { appointmentId: string; doctorFirstName: string } | null
}

/**
 * Painel agregador de reminders condicionais. Renderiza vazio (sumindo do
 * grid) se nenhum dos triggers estiver ativo.
 *
 * MilestoneNudgeCard (em hoje/_components/milestone-nudge-card.tsx) é
 * renderizado pelo feed mobile — não duplicar aqui pra v1.
 */
export function ConditionalPanels({
  tier,
  lastNutritionRegenAt,
  lastWorkoutRegenAt,
  milestoneProgresses,
  reviewPrompt,
}: Props) {
  const hasReview = reviewPrompt !== null
  const hasMilestone = milestoneProgresses.length > 0

  if (!hasReview && !hasMilestone) return null

  return (
    <SecondaryPanel>
      <div className="space-y-3">
        {hasReview && reviewPrompt && (
          <ReviewPromptCard
            appointmentId={reviewPrompt.appointmentId}
            doctorFirstName={reviewPrompt.doctorFirstName}
          />
        )}
        <RegenReminderBanner
          tier={tier}
          lastNutritionRegenAt={lastNutritionRegenAt}
          lastWorkoutRegenAt={lastWorkoutRegenAt}
          apexHref="/suporte"
        />
      </div>
    </SecondaryPanel>
  )
}
