import * as React from 'react';
import { Hr } from '@react-email/components';
import { emailTokens } from '../tokens';

export function EmailDivider() {
  return (
    <Hr
      style={{
        borderColor: emailTokens.color.border,
        borderTop: `1px solid ${emailTokens.color.border}`,
        borderBottom: 'none',
        margin: '20px 0',
      }}
    />
  );
}
