import * as React from 'react';
import { Section } from '@react-email/components';
import { emailTokens } from '../tokens';

interface Props {
  paddingTop?: number;
  paddingBottom?: number;
  children: React.ReactNode;
}

export function EmailSection({ paddingTop, paddingBottom, children }: Props) {
  return (
    <Section
      style={{
        paddingTop: paddingTop ?? emailTokens.spacing.section,
        paddingBottom: paddingBottom ?? 0,
      }}
    >
      {children}
    </Section>
  );
}
