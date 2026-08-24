import * as React from 'react';
import { Text } from '@react-email/components';
import { EmailLayout } from '../../components/email-layout';
import { EmailHero } from '../../components/email-hero';
import { EmailButton } from '../../components/email-button';
import { EmailSection } from '../../components/email-section';
import { emailTokens } from '../../tokens';

export interface EmailChangeEmailProps {
  oldEmail: string;
  newEmail: string;
  confirmUrl: string;
  /** true quando enviado pro endereço novo (precisa confirmação),
   *  false quando vai pro atual (apenas notifica). */
  isNewAddress?: boolean;
}

const t = emailTokens;

const Pill = ({ children }: { children: React.ReactNode }) => (
  <span
    style={{
      fontFamily: t.font.mono,
      fontSize: 14,
      backgroundColor: t.color.accentSoft,
      padding: '2px 8px',
      borderRadius: 6,
      color: t.color.ink,
    }}
  >
    {children}
  </span>
);

export function EmailChangeEmail({
  oldEmail,
  newEmail,
  confirmUrl,
  isNewAddress = true,
}: EmailChangeEmailProps) {
  if (isNewAddress) {
    return (
      <EmailLayout previewText="Confirme seu novo email — Apexy" category="auth">
        <EmailHero monogram title="Você está trocando seu email de acesso.">
          <Text
            style={{
              fontFamily: t.font.body,
              ...t.size.lead,
              color: t.color.ink,
              margin: '0 0 20px 0',
            }}
          >
            Pra concluir a troca de <Pill>{oldEmail}</Pill> pra <Pill>{newEmail}</Pill>, confirme tocando abaixo.
          </Text>
          <EmailSection>
            <EmailButton href={confirmUrl}>Confirmar novo email</EmailButton>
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
              Se você não pediu essa troca, redefina sua senha imediatamente. Nossa equipe está em <strong>seguranca@apexy.app</strong>.
            </Text>
          </EmailSection>
        </EmailHero>
      </EmailLayout>
    );
  }

  // Email pro endereço ATUAL — notifica e dá opção de cancelar.
  return (
    <EmailLayout previewText="Notificação de troca de email — Apexy" category="auth">
      <EmailHero monogram title="Pediram pra trocar o email da sua conta.">
        <Text
          style={{
            fontFamily: t.font.body,
            ...t.size.lead,
            color: t.color.ink,
            margin: '0 0 20px 0',
          }}
        >
          Detectamos um pedido pra trocar de <Pill>{oldEmail}</Pill> pra <Pill>{newEmail}</Pill>. Se foi você, ignore este email — a troca será confirmada quando o novo endereço aprovar.
        </Text>
        <EmailSection paddingTop={4}>
          <Text
            style={{
              fontFamily: t.font.body,
              ...t.size.body,
              color: t.color.ink,
              margin: 0,
            }}
          >
            <strong>Não foi você?</strong> Toque abaixo pra cancelar e proteger sua conta.
          </Text>
        </EmailSection>
        <EmailSection>
          <EmailButton href={confirmUrl} variant="secondary">Cancelar troca</EmailButton>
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
            Considere também redefinir sua senha em Configurações → Segurança. Nossa equipe está em <strong>seguranca@apexy.app</strong>.
          </Text>
        </EmailSection>
      </EmailHero>
    </EmailLayout>
  );
}

EmailChangeEmail.PreviewProps = {
  oldEmail: 'antigo@email.com',
  newEmail: 'novo@email.com',
  confirmUrl: 'https://apexy.app/auth/email-change?token=preview',
} satisfies EmailChangeEmailProps;

export default EmailChangeEmail;
