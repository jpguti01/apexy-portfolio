import * as React from 'react';
import {
  Body,
  Container,
  Head,
  Html,
  Preview,
  Font,
} from '@react-email/components';
import { emailTokens, type EmailCategory } from '../tokens';
import { EmailFooter } from './email-footer';

interface Props {
  previewText: string;
  category: EmailCategory;
  unsubscribeToken?: string;
  children: React.ReactNode;
}

const t = emailTokens;

export function EmailLayout({ previewText, category, unsubscribeToken, children }: Props) {
  return (
    <Html lang="pt-BR">
      <Head>
        <meta name="x-apple-disable-message-reformatting" content="" />
        <Font
          fontFamily="Inter"
          fallbackFontFamily="Helvetica"
          webFont={{
            url: 'https://fonts.gstatic.com/s/inter/v20/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuLyfMZg.ttf',
            format: 'truetype',
          }}
          fontWeight={400}
          fontStyle="normal"
        />
        <Font
          fontFamily="Inter"
          fallbackFontFamily="Helvetica"
          webFont={{
            url: 'https://fonts.gstatic.com/s/inter/v20/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuFuYMZg.ttf',
            format: 'truetype',
          }}
          fontWeight={700}
          fontStyle="normal"
        />
      </Head>
      <Preview>{previewText}</Preview>
      <Body
        style={{
          backgroundColor: t.color.bg,
          fontFamily: t.font.body,
          color: t.color.ink,
          margin: 0,
          padding: '32px 16px',
        }}
      >
        <Container style={{ maxWidth: 560, margin: '0 auto' }}>
          {children}
          <EmailFooter category={category} unsubscribeToken={unsubscribeToken} />
        </Container>
      </Body>
    </Html>
  );
}
