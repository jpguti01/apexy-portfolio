import * as React from 'react';
import { Section, Text, Row, Column } from '@react-email/components';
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

export interface RewardsWeeklyRecapProps {
  doctorName: string;
  /** Pontos ganhos na semana passada (segunda-domingo). */
  pointsThisWeek: number;
  /** Saldo total atual. */
  totalPoints: number;
  /** Nível atual. */
  level: 'bronze' | 'prata' | 'ouro' | 'platina';
  /** Pts pra próximo nível, null se já é Platina. */
  pointsToNext: number | null;
  nextLevel: 'prata' | 'ouro' | 'platina' | null;
  /** Missões da semana. */
  missionsCompleted: number;
  missionsTotal: number;
  /** Indicações que cadastraram esta semana. */
  newReferrals: number;
  /** Recompensas que ele já consegue resgatar agora. */
  affordableRewards: { label: string; cost: number }[];
}

const t = emailTokens;
const REWARDS_URL = 'https://apexy.app/preferencias/plano';

const LEVEL_LABEL: Record<RewardsWeeklyRecapProps['level'], string> = {
  bronze: 'Bronze',
  prata: 'Prata',
  ouro: 'Ouro',
  platina: 'Platina',
};

function StatCell({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <Column
      style={{
        backgroundColor: highlight ? t.color.lime : t.color.accentSoft,
        border: highlight ? 'none' : `1px solid ${t.color.border}`,
        borderRadius: 12,
        padding: '14px 16px',
        verticalAlign: 'top',
      }}
    >
      <Text
        style={{
          fontFamily: t.font.body,
          ...t.size.caption,
          color: highlight ? t.color.limeInk : t.color.inkMuted,
          margin: '0 0 4px 0',
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontFamily: t.font.display,
          fontSize: 32,
          lineHeight: '36px',
          fontWeight: 600,
          color: highlight ? t.color.limeInk : t.color.ink,
          margin: 0,
        }}
      >
        {value}
      </Text>
    </Column>
  );
}

export function RewardsWeeklyRecapEmail({
  doctorName,
  pointsThisWeek,
  totalPoints,
  level,
  pointsToNext,
  nextLevel,
  missionsCompleted,
  missionsTotal,
  newReferrals,
  affordableRewards,
}: RewardsWeeklyRecapProps) {
  const eyebrow = format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR });
  const title =
    pointsThisWeek > 0
      ? `+${pointsThisWeek.toLocaleString('pt-BR')} pts essa semana, ${doctorName}`
      : `Suas missões esperam por você, ${doctorName}`;
  const lead =
    pointsThisWeek > 0
      ? 'Resumo do que você acumulou no Apex Rewards essa semana.'
      : 'Tem missão nova esperando você no painel.';

  return (
    <EmailLayout previewText={title} category="transactional">
      <EmailHero eyebrow={eyebrow} title={title} lead={lead}>
        <EmailSection paddingTop={8}>
          <Row>
            <StatCell
              label="Pontos da semana"
              value={`+${pointsThisWeek.toLocaleString('pt-BR')}`}
              highlight
            />
          </Row>
          <Row style={{ marginTop: 8 }}>
            <StatCell label="Total acumulado" value={totalPoints.toLocaleString('pt-BR')} />
          </Row>
          <Row style={{ marginTop: 8 }}>
            <StatCell label="Nível" value={LEVEL_LABEL[level]} />
          </Row>
          {pointsToNext !== null && nextLevel && (
            <Row style={{ marginTop: 8 }}>
              <StatCell
                label={`Faltam pra ${LEVEL_LABEL[nextLevel]}`}
                value={`${pointsToNext.toLocaleString('pt-BR')} pts`}
              />
            </Row>
          )}
        </EmailSection>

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
            Sua semana
          </Text>
          <Text
            style={{
              fontFamily: t.font.body,
              ...t.size.body,
              color: t.color.ink,
              margin: '0 0 6px 0',
            }}
          >
            ✓ {missionsCompleted} de {missionsTotal} missões completadas
          </Text>
          {newReferrals > 0 && (
            <Text
              style={{
                fontFamily: t.font.body,
                ...t.size.body,
                color: t.color.ink,
                margin: '0 0 6px 0',
              }}
            >
              ✓ {newReferrals} {newReferrals === 1 ? 'novo cadastro' : 'novos cadastros'} via indicação
            </Text>
          )}
        </EmailSection>

        {affordableRewards.length > 0 && (
          <EmailSection>
            <EmailDivider />
            <Text
              style={{
                fontFamily: t.font.display,
                ...t.size.h2,
                fontWeight: 500,
                color: t.color.ink,
                margin: '0 0 8px 0',
              }}
            >
              Você já pode resgatar
            </Text>
            {affordableRewards.slice(0, 3).map((r) => (
              <Section
                key={r.label}
                style={{
                  backgroundColor: t.color.surface,
                  border: `1px solid ${t.color.lime}`,
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 8,
                }}
              >
                <Text
                  style={{
                    fontFamily: t.font.body,
                    ...t.size.body,
                    fontWeight: 600,
                    color: t.color.ink,
                    margin: 0,
                  }}
                >
                  {r.label}
                </Text>
                <Text
                  style={{
                    fontFamily: t.font.body,
                    ...t.size.caption,
                    color: t.color.inkMuted,
                    margin: '4px 0 0 0',
                  }}
                >
                  {r.cost.toLocaleString('pt-BR')} pts
                </Text>
              </Section>
            ))}
          </EmailSection>
        )}

        <EmailSection paddingTop={20}>
          <EmailButton href={REWARDS_URL}>Abrir Apex Rewards</EmailButton>
        </EmailSection>
        <EmailPostscript signature={emailVoice.teamSignature}>
          Tô vendo seu progresso e fica orgulhoso. Continua.
        </EmailPostscript>
      </EmailHero>
    </EmailLayout>
  );
}

RewardsWeeklyRecapEmail.PreviewProps = {
  doctorName: 'Camila',
  pointsThisWeek: 1250,
  totalPoints: 18420,
  level: 'ouro',
  pointsToNext: 1580,
  nextLevel: 'platina',
  missionsCompleted: 4,
  missionsTotal: 6,
  newReferrals: 2,
  affordableRewards: [
    { label: '7 dias Pro grátis', cost: 5000 },
    { label: 'Cupom 20% off marketplace', cost: 3000 },
  ],
} satisfies RewardsWeeklyRecapProps;

export default RewardsWeeklyRecapEmail;
