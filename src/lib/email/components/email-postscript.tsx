import * as React from 'react';
import { Section, Text } from '@react-email/components';
import { emailTokens } from '../tokens';
import { EmailDivider } from './email-divider';

const t = emailTokens;

interface Props {
  signature: string;
  children: React.ReactNode;
}

export function EmailPostscript({ signature, children }: Props) {
  return (
    <Section style={{ marginTop: 24 }}>
      <EmailDivider />
      <Text
        style={{
          fontFamily: t.font.body,
          ...t.size.body,
          color: t.color.inkMuted,
          fontStyle: 'italic',
          margin: '16px 0 8px',
        }}
      >
        {children}
      </Text>
      <Text
        style={{
          fontFamily: t.font.body,
          ...t.size.caption,
          color: t.color.inkMuted,
          margin: 0,
        }}
      >
        {signature}
      </Text>
    </Section>
  );
}
