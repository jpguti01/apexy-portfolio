import * as React from 'react';
import { Section, Text } from '@react-email/components';
import { EmailLayout } from '../../components/email-layout';
import { EmailHero } from '../../components/email-hero';
import { EmailButton } from '../../components/email-button';
import { EmailSection } from '../../components/email-section';
import { emailTokens } from '../../tokens';

export interface InviteEmailProps {
  inviterName: string;
  inviterInitials: string;
  roleLabel: string;
  acceptUrl: string;
}

const t = emailTokens;

export function InviteEmail({
  inviterName,
  inviterInitials,
  roleLabel,
  acceptUrl,
}: InviteEmailProps) {
  return (
    <EmailLayout previewText={`${inviterName} convidou você pra Apexy`} category="auth">
      <EmailHero
        monogram
        title="Você foi convidado."
        lead={`${inviterName} te convidou pra fazer parte da Apexy como ${roleLabel}. Confirme abaixo pra criar seu acesso.`}
      >
        <Section
          style={{
            backgroundColor: t.color.accentSoft,
            borderRadius: 12,
            padding: 14,
            margin: '0 0 20px 0',
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 999,
              backgroundColor: t.color.lime,
              color: t.color.limeInk,
              fontFamily: t.font.display,
              fontWeight: 600,
              fontSize: 16,
              lineHeight: '40px',
              textAlign: 'center',
              marginRight: 12,
              display: 'inline-block',
              verticalAlign: 'middle',
            }}
          >
            {inviterInitials}
          </div>
          <div style={{ display: 'inline-block', verticalAlign: 'middle' }}>
            <Text
              style={{
                fontFamily: t.font.body,
                fontSize: 14,
                color: t.color.ink,
                margin: 0,
                fontWeight: 600,
              }}
            >
              {inviterName}
            </Text>
            <Text
              style={{
                fontFamily: t.font.body,
                ...t.size.caption,
                color: t.color.inkMuted,
                margin: 0,
              }}
            >
              te convidou como {roleLabel}
            </Text>
          </div>
        </Section>
        <EmailSection>
          <EmailButton href={acceptUrl}>Aceitar convite</EmailButton>
        </EmailSection>
      </EmailHero>
    </EmailLayout>
  );
}

InviteEmail.PreviewProps = {
  inviterName: 'Camila Souza',
  inviterInitials: 'CS',
  roleLabel: 'nutricionista',
  acceptUrl: 'https://apexy.app/auth/invite?token=preview',
} satisfies InviteEmailProps;

export default InviteEmail;
