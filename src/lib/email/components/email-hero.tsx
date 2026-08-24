import * as React from 'react';
import { Section, Heading, Text } from '@react-email/components';
import { emailTokens } from '../tokens';
import { EmailMonogram } from './email-monogram';

interface Props {
  /** Compat — não muda mais o render (sempre lockup). */
  monogram?: boolean;
  eyebrow?: string;
  title: string;
  lead?: string;
  children?: React.ReactNode;
}

const t = emailTokens;

function ApexyLockup() {
  return (
    <table
      role="presentation"
      cellPadding={0}
      cellSpacing={0}
      style={{ borderCollapse: 'collapse' }}
    >
      <tbody>
        <tr>
          <td style={{ verticalAlign: 'middle', paddingRight: 12 }}>
            <EmailMonogram size={36} />
          </td>
          <td style={{ verticalAlign: 'middle' }}>
            <span
              style={{
                fontFamily: t.font.display,
                fontSize: 22,
                fontWeight: 700,
                color: t.color.ink,
                letterSpacing: '0',
              }}
            >
              Apexy
            </span>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function EmailHero({ eyebrow, title, lead, children }: Props) {
  const limeRing = `linear-gradient(90deg, ${t.color.lime} 0%, ${t.color.lime} 60%, transparent 100%)`;

  return (
    <Section
      style={{
        backgroundColor: t.color.surface,
        border: `1px solid ${t.color.border}`,
        borderRadius: t.radius.card,
        boxShadow: '0 4px 28px rgba(0, 0, 0, 0.35)',
        overflow: 'hidden',
      }}
    >
      <div style={{ height: 6, background: limeRing }} />
      <Section style={{ padding: '32px 36px 36px' }}>
        <Section style={{ marginBottom: 28 }}>
          <ApexyLockup />
        </Section>
        {eyebrow && (
          <Text
            style={{
              fontFamily: t.font.body,
              fontSize: 12,
              lineHeight: '16px',
              letterSpacing: '0',
              fontWeight: 500,
              color: t.color.inkMuted,
              textTransform: 'uppercase',
              margin: '0 0 12px 0',
            }}
          >
            {eyebrow}
          </Text>
        )}
        <Heading
          as="h1"
          style={{
            fontFamily: t.font.display,
            fontSize: 36,
            lineHeight: '42px',
            letterSpacing: '0',
            fontWeight: 700,
            color: t.color.ink,
            margin: '0 0 16px 0',
          }}
        >
          {title}
        </Heading>
        {lead && (
          <Text
            style={{
              fontFamily: t.font.body,
              fontSize: 17,
              lineHeight: '26px',
              color: t.color.inkMuted,
              margin: '0 0 24px 0',
            }}
          >
            {lead}
          </Text>
        )}
        {children}
      </Section>
    </Section>
  );
}
