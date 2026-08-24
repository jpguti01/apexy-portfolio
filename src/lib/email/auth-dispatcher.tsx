import 'server-only';
import * as React from 'react';
import { render } from '@react-email/render';
import { ConfirmSignupEmail } from './templates/auth/confirm-signup';
import { RecoveryEmail } from './templates/auth/recovery';
import { MagicLinkEmail } from './templates/auth/magic-link';
import { EmailChangeEmail } from './templates/auth/email-change';
import { InviteEmail } from './templates/auth/invite';
import { ReauthEmail } from './templates/auth/reauthentication';

export type AuthEmailType =
  | 'signup'
  | 'recovery'
  | 'magiclink'
  | 'email_change'
  | 'invite'
  | 'reauthentication';

interface BaseInput {
  to: string;
  actionUrl: string;
}

export type AuthEmailInput =
  | (BaseInput & { type: 'signup'; name?: string | null })
  | (BaseInput & { type: 'recovery' })
  | (BaseInput & { type: 'magiclink' })
  | (BaseInput & {
      type: 'email_change';
      oldEmail: string;
      newEmail: string;
      /** true quando o email vai pro endereço NOVO (confirma posse do novo).
       *  false quando vai pro endereço ATUAL (notifica que está perdendo o acesso). */
      isNewAddress: boolean;
    })
  | (BaseInput & {
      type: 'invite';
      inviterName: string;
      inviterInitials: string;
      roleLabel: string;
    })
  | (BaseInput & {
      type: 'reauthentication';
      time?: string;
      date?: string;
      cityApprox?: string;
      browserOs?: string;
    });

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const SUBJECTS: Record<AuthEmailType, string> = {
  signup: 'Confirme seu acesso à Apexy',
  recovery: 'Redefinição de senha — Apexy',
  magiclink: 'Seu link de acesso à Apexy',
  email_change: 'Confirme seu novo email — Apexy',
  invite: 'Convite pra Apexy',
  reauthentication: 'Confirmação de identidade — Apexy',
};

export async function renderAuthEmail(input: AuthEmailInput): Promise<RenderedEmail> {
  let element: React.ReactElement;
  let subject = SUBJECTS[input.type];

  switch (input.type) {
    case 'signup':
      element = <ConfirmSignupEmail name={input.name ?? null} confirmUrl={input.actionUrl} />;
      break;
    case 'recovery':
      element = <RecoveryEmail recoveryUrl={input.actionUrl} />;
      break;
    case 'magiclink':
      element = <MagicLinkEmail magicUrl={input.actionUrl} />;
      break;
    case 'email_change':
      element = (
        <EmailChangeEmail
          oldEmail={input.oldEmail}
          newEmail={input.newEmail}
          confirmUrl={input.actionUrl}
          isNewAddress={input.isNewAddress}
        />
      );
      subject = input.isNewAddress
        ? 'Confirme seu novo email — Apexy'
        : 'Notificação de troca de email — Apexy';
      break;
    case 'invite':
      element = (
        <InviteEmail
          inviterName={input.inviterName}
          inviterInitials={input.inviterInitials}
          roleLabel={input.roleLabel}
          acceptUrl={input.actionUrl}
        />
      );
      subject = `${input.inviterName} convidou você pra Apexy`;
      break;
    case 'reauthentication':
      element = (
        <ReauthEmail
          time={input.time}
          date={input.date}
          cityApprox={input.cityApprox}
          browserOs={input.browserOs}
          confirmUrl={input.actionUrl}
        />
      );
      break;
    default:
      throw new Error(`Unknown auth email type: ${(input as { type: string }).type}`);
  }

  const html = await render(element, { pretty: false });
  const text = await render(element, { plainText: true });
  return { subject, html, text };
}
