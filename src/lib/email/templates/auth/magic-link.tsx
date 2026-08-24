import * as React from 'react';
import { Section, Text } from '@react-email/components';
import { EmailLayout } from '../../components/email-layout';
import { EmailHero } from '../../components/email-hero';
import { EmailButton } from '../../components/email-button';
import { EmailSection } from '../../components/email-section';
import { emailTokens } from '../../tokens';

export interface MagicLinkEmailProps {
  magicUrl: string;
}

const t = emailTokens;

export function MagicLinkEmail({ magicUrl }: MagicLinkEmailProps) {
  return (
    <EmailLayout previewText="Toque uma vez. Sem senha." category="auth">
      <EmailHero
        monogram
        title="Pronto pra entrar."
        lead="Toque no botão abaixo pra acessar sua conta com segurança. O link funciona uma única vez e expira em 15 minutos."
      >
        <EmailSection>
          <EmailButton href={magicUrl}>Entrar na Apexy</EmailButton>
        </EmailSection>
        <EmailSection paddingTop={20}>
          <Text
            style={{
              fontFamily: t.font.body,
              ...t.size.caption,
              color: t.color.inkMuted,
              margin: '0 0 6px 0',
            }}
          >
            Se o botão não funcionar, copie e cole este link:
          </Text>
          <Section
            style={{
              backgroundColor: t.color.accentSoft,
              borderRadius: 8,
              padding: '10px 12px',
              wordBreak: 'break-all',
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
              {magicUrl}
            </Text>
          </Section>
        </EmailSection>
      </EmailHero>
    </EmailLayout>
  );
}

MagicLinkEmail.PreviewProps = {
  magicUrl: 'https://apexy.app/auth/magic?token=preview-abcdef-1234',
} satisfies MagicLinkEmailProps;

export default MagicLinkEmail;
