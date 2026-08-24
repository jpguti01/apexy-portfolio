import * as React from 'react';
import { Section, Text, Link, Row, Column } from '@react-email/components';
import { EmailLayout } from '../components/email-layout';
import { EmailHero } from '../components/email-hero';
import { EmailSection } from '../components/email-section';
import { emailTokens } from '../tokens';

export interface ReviewRequestEmailProps {
  patientName: string;
  doctorName: string;
  reviewUrl: string;
  expiresInDays: number;
}

const t = emailTokens;

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    parts.slice(0, 2).map((s) => s[0]?.toUpperCase() ?? '').join('') || 'A'
  );
}

function StarLink({ rating, baseUrl }: { rating: number; baseUrl: string }) {
  const sep = baseUrl.includes('?') ? '&' : '?';
  return (
    <Link
      href={`${baseUrl}${sep}rating=${rating}`}
      style={{
        display: 'inline-block',
        margin: '0 4px',
        fontSize: 32,
        textDecoration: 'none',
        color: t.color.lime,
      }}
    >
      ★
    </Link>
  );
}

export function ReviewRequestEmail({
  patientName,
  doctorName,
  reviewUrl,
  expiresInDays,
}: ReviewRequestEmailProps) {
  const doctorInitials = initialsOf(doctorName);
  return (
    <EmailLayout
      previewText={`Como foi sua consulta com ${doctorName}, ${patientName}?`}
      category="transactional"
    >
      <EmailHero
        title={`Como foi com ${doctorName}?`}
        lead={`${patientName}, sua avaliação ajuda a manter a qualidade do atendimento na Apexy — e leva 10 segundos. O link expira em ${expiresInDays} dias.`}
      >
        <Section
          style={{
            backgroundColor: t.color.accentSoft,
            borderRadius: 12,
            padding: 14,
            margin: '0 0 24px',
          }}
        >
          <Row>
            <Column style={{ width: 48 }}>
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
                }}
              >
                {doctorInitials}
              </div>
            </Column>
            <Column>
              <Text
                style={{
                  fontFamily: t.font.body,
                  fontSize: 14,
                  fontWeight: 600,
                  color: t.color.ink,
                  margin: 0,
                }}
              >
                {doctorName}
              </Text>
              <Text
                style={{
                  fontFamily: t.font.body,
                  ...t.size.caption,
                  color: t.color.inkMuted,
                  margin: 0,
                }}
              >
                Sua consulta na Apexy
              </Text>
            </Column>
          </Row>
        </Section>
        <EmailSection>
          <Text
            style={{
              fontFamily: t.font.body,
              ...t.size.body,
              color: t.color.ink,
              margin: '0 0 12px 0',
            }}
          >
            Toque na nota:
          </Text>
          <Section style={{ textAlign: 'center', padding: '8px 0' }}>
            {[1, 2, 3, 4, 5].map((r) => (
              <StarLink key={r} rating={r} baseUrl={reviewUrl} />
            ))}
          </Section>
        </EmailSection>
      </EmailHero>
    </EmailLayout>
  );
}

ReviewRequestEmail.PreviewProps = {
  patientName: 'João',
  doctorName: 'Dra. Camila Souza',
  reviewUrl: 'https://apexy.app/review/abc123',
  expiresInDays: 14,
} satisfies ReviewRequestEmailProps;

export default ReviewRequestEmail;
