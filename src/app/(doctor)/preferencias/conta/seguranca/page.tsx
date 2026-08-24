import { SectionFrame } from '../../_components/section-frame';
import { PasswordForm } from './_password-form';
import { SessionsList } from './_sessions-list';
import { MfaPanel } from './_mfa-panel';
import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';

export default async function Page() {
  await requirePortal('doctor');
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <SectionFrame title="Segurança" subtitle="Senha, sessões ativas e proteção da conta">
      <PasswordForm />
      <SessionsList />
      <MfaPanel />

      <section className="bg-surface border border-[var(--color-border)] rounded-card p-6">
        <p className="label-eyebrow mb-1.5">E-mail de login</p>
        <p className="text-sm font-mono text-text-primary">{user?.email}</p>
        <p className="text-[11px] text-text-muted mt-1">
          Pra trocar e-mail, contate{' '}
          <a href="mailto:suporte@apexy.com.br" className="text-brand-primary underline">
            suporte@apexy.com.br
          </a>.
        </p>
      </section>
    </SectionFrame>
  );
}
