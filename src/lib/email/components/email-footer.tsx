import * as React from 'react';
import { Section, Text, Link } from '@react-email/components';
import { emailTokens, type EmailCategory } from '../tokens';
import { emailVoice } from '../voice';
import { getEmailEnv } from '../env';
import { EmailMonogram } from './email-monogram';

interface Props {
  category: EmailCategory;
  unsubscribeToken?: string;
}

const t = emailTokens;

export function EmailFooter({ category, unsubscribeToken }: Props) {
  const env = getEmailEnv();

  const unsubscribeUrl = unsubscribeToken
    ? `${env.baseUrl}/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`
    : null;

  const linkLight: React.CSSProperties = {
    color: t.color.inkMuted,
    textDecoration: 'underline',
  };

  const noticeText =
    category === 'auth'
      ? 'Este é um email automatizado de segurança e não recebe respostas. Se precisar de ajuda, fale com a gente em apex@apexy.app.'
      : category === 'transactional'
        ? emailVoice.transactionalNotice
        : emailVoice.unsubscribeNotice;

  return (
    <>
      {/* Footer block — surfaceDeep pra criar leve hierarquia visual */}
      <Section
        style={{
          backgroundColor: t.color.surfaceDeep,
          border: `1px solid ${t.color.border}`,
          borderRadius: t.radius.card,
          padding: '40px 32px 36px',
          marginTop: 24,
          textAlign: 'center',
        }}
      >
        {/* Lockup */}
        <Section style={{ textAlign: 'center', marginBottom: 8 }}>
          <EmailMonogram size={36} />
        </Section>
        <Text
          style={{
            fontFamily: t.font.display,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: '0',
            color: t.color.ink,
            margin: '4px 0 4px 0',
            textAlign: 'center',
          }}
        >
          Apexy
        </Text>
        <Text
          style={{
            fontFamily: t.font.body,
            fontSize: 11,
            letterSpacing: '0',
            textTransform: 'uppercase',
            color: t.color.inkMuted,
            margin: '0 0 28px 0',
            textAlign: 'center',
          }}
        >
          Performance & Saúde
        </Text>

        {/* Notice em card lime soft */}
        <Section
          style={{
            backgroundColor: t.color.accentSoft,
            border: `1px solid ${t.color.accentSoftBorder}`,
            borderRadius: 10,
            padding: '14px 16px',
            margin: '0 0 28px',
          }}
        >
          <Text
            style={{
              fontFamily: t.font.body,
              fontSize: 13,
              lineHeight: '20px',
              color: t.color.inkMuted,
              margin: 0,
              textAlign: 'center',
            }}
          >
            {category === 'auth' && 'Segurança · '}
            {noticeText}
          </Text>
        </Section>

        {/* Legal info */}
        <Text
          style={{
            fontFamily: t.font.body,
            fontSize: 13,
            lineHeight: '20px',
            fontWeight: 600,
            color: t.color.ink,
            margin: '0 0 4px 0',
            textAlign: 'center',
          }}
        >
          {env.legal.name}
        </Text>
        <Text
          style={{
            fontFamily: t.font.body,
            fontSize: 12,
            lineHeight: '18px',
            color: t.color.inkMuted,
            margin: '0 0 4px 0',
            textAlign: 'center',
          }}
        >
          CNPJ {env.legal.cnpj}
        </Text>
        <Text
          style={{
            fontFamily: t.font.body,
            fontSize: 12,
            lineHeight: '18px',
            color: t.color.inkMuted,
            margin: '0 0 24px 0',
            textAlign: 'center',
          }}
        >
          {env.legal.address}
        </Text>

        {/* Divider sutil */}
        <div
          style={{
            height: 1,
            background: t.color.border,
            margin: '0 0 20px',
          }}
        />

        {/* Links */}
        <Text
          style={{
            fontFamily: t.font.body,
            fontSize: 12,
            color: t.color.inkMuted,
            margin: 0,
            textAlign: 'center',
          }}
        >
          <Link href={`${env.baseUrl}/legal/privacidade`} style={linkLight}>
            Privacidade
          </Link>
          {' · '}
          <Link href={`${env.baseUrl}/legal/termos`} style={linkLight}>
            Termos
          </Link>
          {unsubscribeUrl && (
            <>
              {' · '}
              <Link href={unsubscribeUrl} style={linkLight}>
                Descadastrar
              </Link>
            </>
          )}
        </Text>
      </Section>

      {/* Micro-copy fora do bloco */}
      <Text
        style={{
          fontFamily: t.font.body,
          fontSize: 11,
          color: t.color.inkFaint,
          margin: '14px 0 8px 0',
          textAlign: 'center',
        }}
      >
        © {new Date().getFullYear()} Apexy · {emailVoice.legalDescription}
      </Text>
    </>
  );
}
