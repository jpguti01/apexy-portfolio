import * as React from 'react';
import { Text, Row, Column } from '@react-email/components';
import { EmailLayout } from '../components/email-layout';
import { EmailHero } from '../components/email-hero';
import { EmailButton } from '../components/email-button';
import { EmailSection } from '../components/email-section';
import { EmailDivider } from '../components/email-divider';
import { EmailPostscript } from '../components/email-postscript';
import { emailTokens } from '../tokens';

export interface MarketplaceWeeklyRecapProps {
  doctorName: string;
  /** Drafts criados nos últimos 7d */
  draftsCreated: number;
  /** Drafts aprovados nos últimos 7d */
  draftsApproved: number;
  /** Mensagens efetivamente enviadas */
  sentCount: number;
  /** Pending agora aguardando review */
  pendingNow: number;
  /** Approval rate % */
  approvalRate: number;
  /** Top agent label (já formatado pelo caller, ex: "Cobrança Educada") */
  topAgentLabel: string | null;
  /** Count do top agent */
  topAgentCount: number;
  /** Send success rate % */
  sendSuccessRate: number;
  /** Token pra unsubscribe (CAN-SPAM/LGPD) */
  unsubscribeToken?: string;
}

const t = emailTokens;

function StatCard({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <Column
      style={{
        backgroundColor: accent ? t.color.accentSoft : t.color.surface,
        border: `1px solid ${accent ? t.color.accentSoftBorder : t.color.border}`,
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
          fontSize: 24,
          fontWeight: 800,
          lineHeight: 1.1,
          color: accent ? t.color.lime : t.color.ink,
          margin: 0,
        }}
      >
        {value}
      </Text>
    </Column>
  );
}

export function MarketplaceWeeklyRecapEmail(props: MarketplaceWeeklyRecapProps) {
  const hasActivity = props.draftsCreated > 0;
  const hasPending = props.pendingNow > 0;

  const firstName = props.doctorName.split(' ')[0];
  const heroLead = hasActivity
    ? `Nos últimos 7 dias, o Apex preparou ${props.draftsCreated} ${props.draftsCreated === 1 ? 'rascunho' : 'rascunhos'} pra você.`
    : 'Nenhum rascunho gerado nos últimos 7 dias — talvez seus pacientes estejam todos em dia.';

  const previewText = hasPending
    ? `${props.pendingNow} ${props.pendingNow === 1 ? 'rascunho aguarda' : 'rascunhos aguardam'} sua revisão`
    : `Sua semana com Apex Assistente — ${props.draftsCreated} ${props.draftsCreated === 1 ? 'rascunho' : 'rascunhos'} gerado(s)`;

  return (
    <EmailLayout
      previewText={previewText}
      category="transactional"
      unsubscribeToken={props.unsubscribeToken}
    >
      <EmailHero
        eyebrow="Apex Assistente · semana"
        title={`Sua semana, ${firstName}`}
        lead={heroLead}
      />

      {/* Pending alert (se tem) */}
      {hasPending && (
        <EmailSection>
          <div
            style={{
              backgroundColor: t.color.accentSoft,
              border: `1px solid ${t.color.accentSoftBorder}`,
              borderRadius: 12,
              padding: '14px 16px',
            }}
          >
            <Text
              style={{
                fontFamily: t.font.body,
                ...t.size.body,
                color: t.color.ink,
                margin: '0 0 8px 0',
                fontWeight: 600,
              }}
            >
              ⏰ {props.pendingNow} {props.pendingNow === 1 ? 'rascunho aguarda' : 'rascunhos aguardam'} sua revisão
            </Text>
            <Text
              style={{
                fontFamily: t.font.body,
                ...t.size.caption,
                color: t.color.inkMuted,
                margin: 0,
              }}
            >
              Cada rascunho tem 7 dias antes de expirar. Cobranças com link PIX viram receita real.
            </Text>
          </div>
        </EmailSection>
      )}

      {/* Stats grid */}
      {hasActivity && (
        <EmailSection>
          <Text
            style={{
              fontFamily: t.font.display,
              ...t.size.h2,
              color: t.color.ink,
              margin: '0 0 12px 0',
            }}
          >
            Números da semana
          </Text>
          <Row>
            <StatCard label="Drafts criados" value={String(props.draftsCreated)} />
            <Column style={{ width: 12 }} />
            <StatCard label="Aprovados" value={String(props.draftsApproved)} accent />
          </Row>
          <Row style={{ marginTop: 12 }}>
            <StatCard label="Enviados WhatsApp" value={String(props.sentCount)} />
            <Column style={{ width: 12 }} />
            <StatCard label="Approval rate" value={`${props.approvalRate}%`} />
          </Row>
          {props.sentCount > 0 && props.sendSuccessRate < 100 && (
            <Row style={{ marginTop: 12 }}>
              <StatCard
                label="Send success"
                value={`${props.sendSuccessRate}%`}
              />
            </Row>
          )}
        </EmailSection>
      )}

      {/* Top agent (se tem) */}
      {props.topAgentLabel && props.topAgentCount > 0 && (
        <EmailSection>
          <Text
            style={{
              fontFamily: t.font.body,
              ...t.size.caption,
              color: t.color.inkMuted,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              margin: '0 0 6px 0',
            }}
          >
            Top agent
          </Text>
          <Text
            style={{
              fontFamily: t.font.display,
              ...t.size.h2,
              color: t.color.ink,
              margin: 0,
            }}
          >
            {props.topAgentLabel}{' '}
            <span style={{ color: t.color.inkMuted, fontWeight: 400 }}>
              · {props.topAgentCount} {props.topAgentCount === 1 ? 'draft' : 'drafts'}
            </span>
          </Text>
        </EmailSection>
      )}

      {/* CTA */}
      <EmailSection>
        <EmailButton
          href={
            hasPending
              ? 'https://apexy.app/aprovacoes'
              : 'https://apexy.app/admin/agents'
          }
        >
          {hasPending ? 'Revisar pendentes' : 'Ver dashboard'}
        </EmailButton>
      </EmailSection>

      <EmailDivider />

      <EmailPostscript signature="— Time Apexy">
        <Text
          style={{
            fontFamily: t.font.body,
            ...t.size.caption,
            color: t.color.inkMuted,
            margin: '0 0 8px 0',
          }}
        >
          Você está recebendo esse digest porque tem o <strong>Apex Assistente</strong> ativo. Receita recorrente do Apex roda mesmo quando você dorme.
        </Text>
      </EmailPostscript>
    </EmailLayout>
  );
}
