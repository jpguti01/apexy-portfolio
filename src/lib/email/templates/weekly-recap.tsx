import * as React from 'react';
import { Text, Row, Column } from '@react-email/components';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { EmailLayout } from '../components/email-layout';
import { EmailHero } from '../components/email-hero';
import { EmailButton } from '../components/email-button';
import { EmailSection } from '../components/email-section';
import { EmailDivider } from '../components/email-divider';
import { EmailPostscript } from '../components/email-postscript';
import { emailTokens } from '../tokens';
import { emailVoice } from '../voice';

export interface WeeklyRecapEmailProps {
  profileName: string;
  doctorName?: string | null;
  /** Backwards-compat fields (legacy callers). */
  title?: string;
  body?: string;
  cta_href?: string;
  stats?: {
    streakDays: number;
    streakDelta: number;
    achievementsThisWeek: { id: string; title: string; difficulty: string }[];
    hydrationAvgMl: number | null;
    hydrationDelta: number | null;
    nextQuestPreview: string | null;
  };
}

const t = emailTokens;

function StatCard({
  label,
  value,
  delta,
}: {
  label: string;
  value: string;
  delta?: string;
}) {
  return (
    <Column
      style={{
        backgroundColor: t.color.accentSoft,
        border: `1px solid ${t.color.border}`,
        borderRadius: 12,
        padding: '14px 16px',
        verticalAlign: 'top',
      }}
    >
      <Text
        style={{
          fontFamily: t.font.body,
          ...t.size.caption,
          color: t.color.inkMuted,
          margin: '0 0 4px 0',
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontFamily: t.font.display,
          fontSize: 28,
          lineHeight: '32px',
          fontWeight: 600,
          color: t.color.ink,
          margin: 0,
        }}
      >
        {value}
      </Text>
      {delta && (
        <Text
          style={{
            fontFamily: t.font.body,
            ...t.size.caption,
            color: t.color.success,
            margin: '4px 0 0 0',
          }}
        >
          {delta}
        </Text>
      )}
    </Column>
  );
}

export function WeeklyRecapEmail({
  profileName,
  doctorName,
  title,
  body,
  cta_href,
  stats,
}: WeeklyRecapEmailProps) {
  const eyebrow = format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR });
  const fallbackTitle = title ?? `Sua semana, ${profileName}`;
  const fallbackBody =
    body ?? 'Resumo dos seus hábitos e conquistas dessa semana na Apexy.';

  return (
    <EmailLayout previewText={fallbackBody.slice(0, 90)} category="transactional">
      <EmailHero eyebrow={eyebrow} title={fallbackTitle} lead={fallbackBody}>
        {stats && (
          <EmailSection paddingTop={8}>
            <Row>
              <StatCard
                label="Sequência"
                value={`${stats.streakDays}d`}
                delta={
                  stats.streakDelta > 0
                    ? `+${stats.streakDelta} vs semana anterior`
                    : undefined
                }
              />
            </Row>
            {stats.hydrationAvgMl !== null && (
              <Row style={{ marginTop: 8 }}>
                <StatCard
                  label="Hidratação média"
                  value={`${(stats.hydrationAvgMl / 1000).toFixed(1)} L`}
                  delta={
                    stats.hydrationDelta && stats.hydrationDelta > 0
                      ? `+${stats.hydrationDelta} ml/dia`
                      : undefined
                  }
                />
              </Row>
            )}
          </EmailSection>
        )}
        {stats?.achievementsThisWeek?.length ? (
          <EmailSection>
            <Text
              style={{
                fontFamily: t.font.display,
                ...t.size.h2,
                fontWeight: 500,
                color: t.color.ink,
                margin: '0 0 8px 0',
              }}
            >
              Conquistas
            </Text>
            {stats.achievementsThisWeek.map((a) => (
              <Text
                key={a.id}
                style={{
                  fontFamily: t.font.body,
                  ...t.size.body,
                  color: t.color.ink,
                  margin: '0 0 6px 0',
                }}
              >
                ✓ {a.title}
              </Text>
            ))}
          </EmailSection>
        ) : null}
        {stats?.nextQuestPreview && (
          <EmailSection>
            <EmailDivider />
            <Text
              style={{
                fontFamily: t.font.body,
                ...t.size.body,
                color: t.color.inkMuted,
                margin: 0,
              }}
            >
              <strong>Próxima missão:</strong> {stats.nextQuestPreview}
            </Text>
          </EmailSection>
        )}
        {cta_href && (
          <EmailSection paddingTop={20}>
            <EmailButton href={cta_href}>Abrir na Apexy</EmailButton>
          </EmailSection>
        )}
        {doctorName ? (
          <EmailPostscript signature={`— ${doctorName}, sua nutricionista na Apexy`}>
            Tô olhando seu progresso — qualquer dúvida me chama no app.
          </EmailPostscript>
        ) : (
          <EmailPostscript signature={emailVoice.founderSignature}>
            Continua firme. Pequenos hábitos, semana após semana, mudam tudo.
          </EmailPostscript>
        )}
      </EmailHero>
    </EmailLayout>
  );
}

WeeklyRecapEmail.PreviewProps = {
  profileName: 'João',
  doctorName: 'Dra. Camila',
  stats: {
    streakDays: 7,
    streakDelta: 2,
    achievementsThisWeek: [
      { id: '1', title: 'Hidratação 3 dias seguidos', difficulty: 'medium' },
      { id: '2', title: 'Treino completo', difficulty: 'easy' },
    ],
    hydrationAvgMl: 2400,
    hydrationDelta: 200,
    nextQuestPreview: '5 dias seguidos de check-in',
  },
} satisfies WeeklyRecapEmailProps;

export default WeeklyRecapEmail;
