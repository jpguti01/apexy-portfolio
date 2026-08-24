import * as React from 'react';
import { Text } from '@react-email/components';
import { EmailLayout } from '../../components/email-layout';
import { EmailHero } from '../../components/email-hero';
import { EmailButton } from '../../components/email-button';
import { EmailSection } from '../../components/email-section';
import { emailTokens } from '../../tokens';

export interface ConfirmSignupEmailProps {
  name?: string | null;
  confirmUrl: string;
}

const t = emailTokens;

export function ConfirmSignupEmail({ name, confirmUrl }: ConfirmSignupEmailProps) {
  const greeting = name ? `Bem-vindo, ${name}.` : 'Bem-vindo à Apexy.';
  return (
    <EmailLayout
      previewText="Falta um passo pra começar — toque pra ativar sua conta"
      category="auth"
    >
      <EmailHero
        monogram
        title={greeting}
        lead="Sua conta foi criada com sucesso. Pra garantir que é você, confirme seu email tocando no botão abaixo."
      >
        <EmailSection>
          <EmailButton href={confirmUrl}>Confirmar meu email</EmailButton>
        </EmailSection>
        <EmailSection paddingTop={20}>
          <Text
            style={{
              fontFamily: t.font.body,
              ...t.size.caption,
              color: t.color.inkMuted,
              margin: 0,
            }}
          >
            Esse link é válido por 24 horas. Se você não criou uma conta na Apexy, ignore este email — nada será ativado.
          </Text>
        </EmailSection>
      </EmailHero>
    </EmailLayout>
  );
}

ConfirmSignupEmail.PreviewProps = {
  name: 'João Pedro',
  confirmUrl: 'https://apexy.app/auth/confirm?token=preview',
} satisfies ConfirmSignupEmailProps;

export default ConfirmSignupEmail;
