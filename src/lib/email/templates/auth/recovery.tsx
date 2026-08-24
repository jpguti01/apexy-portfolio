import * as React from 'react';
import { EmailLayout } from '../../components/email-layout';
import { EmailHero } from '../../components/email-hero';
import { EmailButton } from '../../components/email-button';
import { EmailSection } from '../../components/email-section';
import { EmailCallout } from '../../components/email-callout';

export interface RecoveryEmailProps {
  recoveryUrl: string;
}

export function RecoveryEmail({ recoveryUrl }: RecoveryEmailProps) {
  return (
    <EmailLayout previewText="Pedimos uma confirmação antes de continuar" category="auth">
      <EmailHero
        monogram
        title="Recebemos um pedido pra redefinir sua senha."
        lead="Se foi você, toque abaixo pra escolher uma nova senha. O link expira em 1 hora."
      >
        <EmailSection>
          <EmailButton href={recoveryUrl}>Redefinir senha</EmailButton>
        </EmailSection>
        <EmailCallout>
          <strong>Não foi você?</strong> Sua conta está segura — basta ignorar este email. Considere ativar verificação em dois fatores em Configurações → Segurança.
        </EmailCallout>
      </EmailHero>
    </EmailLayout>
  );
}

RecoveryEmail.PreviewProps = {
  recoveryUrl: 'https://apexy.app/auth/reset?token=preview',
} satisfies RecoveryEmailProps;

export default RecoveryEmail;
