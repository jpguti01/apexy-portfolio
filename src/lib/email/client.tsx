import 'server-only';
import { Resend } from 'resend';
import { fromAddressFor, getResend } from './senders';
import { WeeklyRecapEmail, type WeeklyRecapEmailProps } from './templates/weekly-recap';
import { ReviewRequestEmail, type ReviewRequestEmailProps } from './templates/review-request';
import { RewardsWeeklyRecapEmail, type RewardsWeeklyRecapProps } from './templates/rewards-weekly-recap';
import { CampaignLaunchEmail, type CampaignLaunchEmailProps } from './templates/campaign-launch';
import { MarketplaceWeeklyRecapEmail, type MarketplaceWeeklyRecapProps } from './templates/marketplace-recap';

// Re-export getResend pra compat com call-sites antigos.
export { getResend };
export type { Resend };

export async function sendWeeklyRecap(to: string, props: WeeklyRecapEmailProps): Promise<void> {
  await getResend().emails.send({
    from: fromAddressFor('transactional'),
    to,
    subject: props.title ?? 'Sua semana no Apexy',
    react: <WeeklyRecapEmail {...props} />,
  });
}

export async function sendReviewRequest(to: string, props: ReviewRequestEmailProps): Promise<void> {
  await getResend().emails.send({
    from: fromAddressFor('transactional'),
    to,
    subject: `Como foi sua consulta com ${props.doctorName}?`,
    react: <ReviewRequestEmail {...props} />,
  });
}

export async function sendCampaignLaunch(to: string, props: CampaignLaunchEmailProps): Promise<void> {
  const subject = `${props.bannerText ?? props.campaignName} — Apex Rewards`;
  await getResend().emails.send({
    from: fromAddressFor('marketing'),
    to,
    subject,
    react: <CampaignLaunchEmail {...props} />,
  });
}

export async function sendMarketplaceWeeklyRecap(to: string, props: MarketplaceWeeklyRecapProps): Promise<void> {
  const subject = props.sentCount > 0
    ? `${props.sentCount} mensagens enviadas esta semana, ${props.doctorName}`
    : `Seu Apex Assistente da semana — ${props.doctorName}`;
  await getResend().emails.send({
    from: fromAddressFor('transactional'),
    to,
    subject,
    react: <MarketplaceWeeklyRecapEmail {...props} />,
  });
}

export async function sendRewardsWeeklyRecap(to: string, props: RewardsWeeklyRecapProps): Promise<void> {
  const subject = props.pointsThisWeek > 0
    ? `+${props.pointsThisWeek.toLocaleString('pt-BR')} pts esta semana, ${props.doctorName}`
    : `Suas missões da semana esperam por você, ${props.doctorName}`;
  await getResend().emails.send({
    from: fromAddressFor('transactional'),
    to,
    subject,
    react: <RewardsWeeklyRecapEmail {...props} />,
  });
}
