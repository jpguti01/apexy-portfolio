import * as React from 'react';
import { Section, Text } from '@react-email/components';
import { emailTokens } from '../tokens';

const t = emailTokens;

interface Props {
  tone?: 'info' | 'warn' | 'success';
  children: React.ReactNode;
}

const TONE: Record<
  NonNullable<Props['tone']>,
  { bg: string; border: string }
> = {
  info: { bg: t.color.accentSoft, border: t.color.accentSoftBorder },
  warn: { bg: 'rgba(252, 165, 165, 0.10)', border: 'rgba(252, 165, 165, 0.20)' },
  success: { bg: 'rgba(190, 242, 100, 0.10)', border: 'rgba(190, 242, 100, 0.20)' },
};

export function EmailCallout({ tone = 'info', children }: Props) {
  const palette = TONE[tone];
  return (
    <Section
      style={{
        backgroundColor: palette.bg,
        border: `1px solid ${palette.border}`,
        borderRadius: 12,
        padding: '14px 16px',
        margin: '16px 0',
      }}
    >
      <Text
        style={{
          fontFamily: t.font.body,
          ...t.size.body,
          color: t.color.ink,
          margin: 0,
        }}
      >
        {children}
      </Text>
    </Section>
  );
}
