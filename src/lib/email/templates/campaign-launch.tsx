import * as React from 'react';
import { Section, Text } from '@react-email/components';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { EmailLayout } from '../components/email-layout';
import { EmailHero } from '../components/email-hero';
import { EmailButton } from '../components/email-button';
import { EmailSection } from '../components/email-section';
import { EmailPostscript } from '../components/email-postscript';
import { emailTokens } from '../tokens';
import { emailVoice } from '../voice';

export interface CampaignLaunchEmailProps {
  doctorName: string;
  campaignName: string;
  description: string | null;
  bannerText: string | null;
  bannerRgb: string;
  multiplierText: string | null;
  discountText: string | null;
  endsAtIso: string;
  /** Optional — futuro: deep link da campanha. */
  ctaUrl?: string;
  /** Optional — habilita link "Descadastrar" no footer. */
  unsubscribeToken?: string;
}

const t = emailTokens;

export function CampaignLaunchEmail({
  doctorName,
  campaignName,
  description,
  bannerText,
  bannerRgb,
  multiplierText,
  discountText,
  endsAtIso,
  ctaUrl,
  unsubscribeToken,
}: CampaignLaunchEmailProps) {
  const today = new Date();
  const eyebrow = format(today, "EEEE, d 'de' MMMM", { locale: ptBR });
  const headline = bannerText ?? campaignName;
  const endsAtLabel = format(new Date(endsAtIso), "d 'de' MMMM", { locale: ptBR });
  const accent = `rgb(${bannerRgb})`;

  return (
    <EmailLayout
      previewText={headline}
      category="marketing"
      unsubscribeToken={unsubscribeToken}
    >
      <EmailHero
        eyebrow={eyebrow}
        title={headline}
        lead={description ?? `${doctorName}, uma nova campanha do Apex Rewards começou.`}
      >
        <Section
          style={{
            backgroundColor: t.color.surface,
            border: `1px solid ${t.color.border}`,
            borderLeft: `3px solid ${accent}`,
            borderRadius: 12,
            padding: 16,
            margin: '4px 0 20px',
          }}
        >
          <Text
            style={{
              fontFamily: t.font.body,
              ...t.size.caption,
              color: t.color.inkMuted,
              textTransform: 'uppercase',
              letterSpacing: 1,
              margin: '0 0 6px 0',
            }}
          >
            {campaignName}
          </Text>
          {multiplierText && (
            <Text
              style={{
                fontFamily: t.font.display,
                fontSize: 22,
                lineHeight: '28px',
                fontWeight: 600,
                color: t.color.ink,
                margin: '0 0 4px 0',
              }}
            >
              {multiplierText}
            </Text>
          )}
          {discountText && (
            <Text
              style={{
                fontFamily: t.font.body,
                ...t.size.body,
                color: t.color.ink,
                margin: '0 0 4px 0',
              }}
            >
              {discountText}
            </Text>
          )}
          <Text
            style={{
              fontFamily: t.font.body,
              ...t.size.caption,
              color: t.color.inkMuted,
              margin: '8px 0 0 0',
            }}
          >
            Termina em {endsAtLabel}
          </Text>
        </Section>
        {ctaUrl && (
          <EmailSection paddingTop={4}>
            <EmailButton href={ctaUrl}>Ver campanha</EmailButton>
          </EmailSection>
        )}
        <EmailPostscript signature={emailVoice.founderSignature}>
          Quando lancei a Apexy, era pra ter exatamente esse tipo de conversa com você.
        </EmailPostscript>
      </EmailHero>
    </EmailLayout>
  );
}

CampaignLaunchEmail.PreviewProps = {
  doctorName: 'Camila',
  campaignName: 'Junho Mais Saudável',
  description: '30 dias com nutricionistas premiados, multiplicadores extras e cupom exclusivo.',
  bannerText: 'Junho Mais Saudável',
  bannerRgb: '199 232 90',
  multiplierText: '2x pontos em todas as consultas',
  discountText: '25% off na primeira consulta com cupom JUN26',
  endsAtIso: '2026-06-30T23:59:59Z',
  ctaUrl: 'https://apexy.app/campanhas/junho',
} satisfies CampaignLaunchEmailProps;

export default CampaignLaunchEmail;
