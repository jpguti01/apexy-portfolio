import * as React from 'react';
import { Section, Text } from '@react-email/components';
import { EmailLayout } from '../../components/email-layout';
import { EmailHero } from '../../components/email-hero';
import { EmailButton } from '../../components/email-button';
import { EmailSection } from '../../components/email-section';
import { emailTokens } from '../../tokens';

export interface ReauthEmailProps {
  time?: string;
  date?: string;
  cityApprox?: string;
  browserOs?: string;
  confirmUrl: string;
}

const t = emailTokens;

export function ReauthEmail({
  time,
  date,
  cityApprox,
  browserOs,
  confirmUrl,
}: ReauthEmailProps) {
  const hasMetadata = !!cityApprox || !!browserOs;
  const hasWhen = !!time && !!date;
  return (
    <EmailLayout previewText="Confirmação de identidade — Apexy" category="auth">
      <EmailHero
        monogram
        title="Confirme que é você."
        lead={
          hasWhen
            ? `Detectamos uma ação sensível na sua conta às ${time} em ${date}. Pra continuar, confirme abaixo.`
            : 'Detectamos uma ação sensível na sua conta. Pra continuar, confirme abaixo.'
        }
      >
        <EmailSection>
          <EmailButton href={confirmUrl}>Confirmar identidade</EmailButton>
        </EmailSection>
        {hasMetadata && (
          <Section
            style={{
              backgroundColor: t.color.accentSoft,
              borderRadius: 8,
              padding: '10px 12px',
              margin: '20px 0 0',
            }}
          >
            <Text
              style={{
                fontFamily: t.font.mono,
                fontSize: 13,
                color: t.color.ink,
                margin: 0,
              }}
            >
              {cityApprox && `Origem: ${cityApprox}`}
              {cityApprox && browserOs && ' • '}
              {browserOs && `Dispositivo: ${browserOs}`}
            </Text>
          </Section>
        )}
      </EmailHero>
    </EmailLayout>
  );
}

ReauthEmail.PreviewProps = {
  time: '14:32',
  date: '9 de maio',
  cityApprox: 'São Paulo, BR',
  browserOs: 'Chrome em macOS',
  confirmUrl: 'https://apexy.app/auth/reauth?token=preview',
} satisfies ReauthEmailProps;

export default ReauthEmail;
