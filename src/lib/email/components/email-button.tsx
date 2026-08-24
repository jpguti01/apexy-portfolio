import * as React from 'react';
import { Button } from '@react-email/components';
import { emailTokens } from '../tokens';

const t = emailTokens;

interface Props {
  href: string;
  variant?: 'primary' | 'secondary';
  children: React.ReactNode;
}

export function EmailButton({ href, variant = 'primary', children }: Props) {
  const isPrimary = variant === 'primary';
  return (
    <Button
      href={href}
      style={{
        backgroundColor: isPrimary ? t.color.lime : t.color.surface,
        color: isPrimary ? t.color.limeInk : t.color.ink,
        border: isPrimary ? 'none' : `1px solid ${t.color.border}`,
        borderRadius: t.radius.button,
        fontFamily: t.font.body,
        fontWeight: 600,
        fontSize: 16,
        lineHeight: '20px',
        padding: '14px 24px',
        textDecoration: 'none',
        display: 'inline-block',
      }}
    >
      {children}
    </Button>
  );
}
