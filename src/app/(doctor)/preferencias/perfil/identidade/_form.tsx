'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ChevronDown, Clock3, LockKeyhole, ShieldCheck } from 'lucide-react';
import { SPECIALTIES, getSpecialtyDefinition } from '@/lib/doctor/specialist-apps';
import { useExplicitSave } from '../../_components/hooks/use-explicit-save';
import { useAutoSave } from '../../_components/hooks/use-auto-save';
import { useCriticalAction } from '../../_components/hooks/use-critical-action';
import { CriticalConfirmModal } from '../../_components/critical-confirm-modal';
import { usePublicPreview } from '../../_components/public-preview-provider';

interface Initial {
  name: string;
  email: string;
  phone: string | null;
  specialty: string | null;
  crn: string | null;
  tagline: string | null;
  bio: string | null;
  formation: string | null;
  years_experience: number | null;
  instagram_handle: string | null;
  credential_lock: {
    locked: boolean;
    status: string | null;
    type: string | null;
    number: string | null;
    issuing_body: string | null;
  };
}

type IdentitySaveValues = {
  name: string;
  phone: string | null;
  crn?: string | null;
};

export function IdentidadeForm({ initial }: { initial: Initial }) {
  const router = useRouter();
  const { patch: patchPreview } = usePublicPreview();
  const credentialLocked = initial.credential_lock.locked;

  // Bloco de identidade — explícito
  const [identity, setIdentity] = useState({
    name: initial.name,
    phone: initial.phone,
    crn: initial.crn,
    specialty: initial.specialty,
  });

  // Bloco de conteúdo — auto-save
  const [tagline, setTagline] = useState(initial.tagline);
  const [bio, setBio] = useState(initial.bio);
  const [formation, setFormation] = useState(initial.formation);
  const [yearsExperience, setYearsExperience] = useState(initial.years_experience);
  const [instagramHandle, setInstagramHandle] = useState(initial.instagram_handle);

  // Sync preview otimista (foto/capa editadas direto no hero)
  useEffect(() => {
    patchPreview({
      tagline,
      bio,
      yearsExperience,
    });
  }, [tagline, bio, yearsExperience, patchPreview]);

  // useExplicitSave — bloco identidade (sem specialty, que é crítico)
  const identitySaveValues: IdentitySaveValues = credentialLocked
    ? { name: identity.name, phone: identity.phone }
    : { name: identity.name, phone: identity.phone, crn: identity.crn };
  const identityInitialValues: IdentitySaveValues = credentialLocked
    ? { name: initial.name, phone: initial.phone }
    : { name: initial.name, phone: initial.phone, crn: initial.crn };

  const explicit = useExplicitSave({
    values: identitySaveValues,
    initial: identityInitialValues,
    onSave: async (v) => {
      const res = await fetch('/api/doctor-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(v),
      });
      if (!res.ok) throw new Error((await res.json() as { error?: string }).error ?? 'Erro');
      router.refresh();
    },
  });

  // useAutoSave — bloco conteúdo
  useAutoSave({
    value: { tagline, bio, formation, years_experience: yearsExperience, instagram_handle: instagramHandle },
    initial: {
      tagline: initial.tagline,
      bio: initial.bio,
      formation: initial.formation,
      years_experience: initial.years_experience,
      instagram_handle: initial.instagram_handle,
    },
    onSave: async (v) => {
      const res = await fetch('/api/doctor-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(v),
      });
      if (!res.ok) throw new Error((await res.json() as { error?: string }).error ?? 'Erro');
      router.refresh();
    },
  });

  // useCriticalAction — trocar especialidade
  const [pendingSpecialty, setPendingSpecialty] = useState<string | null>(null);
  const specialtyAction = useCriticalAction({
    title: 'Trocar especialidade?',
    body: (
      <p>
        As tags da especialidade atual serão removidas. Você precisará selecionar
        novas tags em <em>Áreas de atuação</em>.
      </p>
    ),
    confirmLabel: 'Trocar',
    variant: 'warning',
    actionKey: 'specialty_change',
    onConfirm: async () => {
      const res = await fetch('/api/doctor-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ specialty: pendingSpecialty }),
      });
      if (!res.ok) throw new Error((await res.json() as { error?: string }).error ?? 'Erro');
      setIdentity((p) => ({ ...p, specialty: pendingSpecialty }));
      router.refresh();
    },
  });

  return (
    <>
      {/* Bloco Identidade (explícito) */}
      <section className="bg-surface rounded-card border border-[var(--color-border)] p-6 space-y-5" id="identidade">
        <header>
          <h3 className="heading-card text-base">Dados básicos</h3>
          <p className="meta mt-0.5">Nome, contato e registro profissional</p>
        </header>

        <Field label="Nome completo">
          <input
            value={identity.name}
            onChange={(e) => setIdentity({ ...identity, name: e.target.value })}
            className="flex-1 bg-transparent outline-none text-sm text-text-primary"
          />
        </Field>
        <Field label="E-mail" muted>
          <input value={initial.email} disabled className="flex-1 bg-transparent outline-none text-sm text-text-primary cursor-not-allowed" />
        </Field>
        <Field label="Telefone">
          <input
            value={identity.phone ?? ''}
            onChange={(e) => setIdentity({ ...identity, phone: e.target.value })}
            placeholder="+55 11 99999-9999"
            className="flex-1 bg-transparent outline-none text-sm text-text-primary"
          />
        </Field>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="Especialidade">
            <select
              value={identity.specialty ?? ''}
              disabled={credentialLocked}
              onChange={(e) => {
                setPendingSpecialty(e.target.value || null);
                specialtyAction.trigger();
              }}
              className="min-w-0 flex-1 bg-transparent outline-none text-sm text-text-primary appearance-none cursor-pointer disabled:cursor-not-allowed disabled:text-text-muted"
            >
              <option value="">—</option>
              {SPECIALTIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <ChevronDown size={14} className="text-text-muted shrink-0" aria-hidden />
          </Field>
          <Field label={`Registro (${getSpecialtyDefinition(identity.specialty)?.regLabel ?? 'profissional'})`}>
            <input
              value={identity.crn ?? ''}
              disabled={credentialLocked}
              onChange={(e) => setIdentity({ ...identity, crn: e.target.value })}
              placeholder={credentialLocked ? undefined : 'Informe quando tiver registro ativo'}
              className="min-w-0 flex-1 bg-transparent outline-none text-sm text-text-primary disabled:cursor-not-allowed disabled:text-text-muted"
            />
          </Field>
        </div>
        <CredentialLockNotice credentialLock={initial.credential_lock} specialty={identity.specialty} />

        {explicit.dirty && (
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-hairline)]">
            <button
              onClick={() => {
                const s = explicit.discard();
                setIdentity((p) => ({ ...p, ...s }));
              }}
              className="btn-secondary px-4 py-2 text-sm"
            >
              Descartar
            </button>
            <button
              onClick={() => void explicit.save()}
              className="btn-primary w-auto px-5 py-2 text-sm inline-flex items-center gap-2"
            >
              Salvar
            </button>
          </div>
        )}
      </section>

      {/* Bloco Conteúdo (auto-save) */}
      <section className="bg-surface rounded-card border border-[var(--color-border)] p-6 space-y-5">
        <header>
          <h3 className="heading-card text-base">Apresentação</h3>
          <p className="meta mt-0.5">Como você se descreve no marketplace. Auto-salva.</p>
        </header>

        <Field label="Tagline (frase curta, máx 80)" id="tagline">
          <input
            value={tagline ?? ''}
            onChange={(e) => setTagline(e.target.value.slice(0, 80))}
            className="flex-1 bg-transparent outline-none text-sm text-text-primary"
          />
        </Field>
        <p className="text-[11px] text-text-faint -mt-2">{(tagline?.length ?? 0)}/80</p>

        <label className="block" id="bio">
          <span className="label-eyebrow block mb-1.5">Bio (recomendado ≥100 chars)</span>
          <textarea
            value={bio ?? ''}
            onChange={(e) => setBio(e.target.value)}
            rows={4}
            className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input p-3 text-sm text-text-primary outline-none"
          />
        </label>

        <label className="block" id="formacao">
          <span className="label-eyebrow block mb-1.5">Formação (recomendado ≥250 chars)</span>
          <textarea
            value={formation ?? ''}
            onChange={(e) => setFormation(e.target.value)}
            rows={5}
            className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input p-3 text-sm text-text-primary outline-none"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Anos de experiência" id="experiencia">
            <input
              type="number"
              min="0"
              value={yearsExperience ?? ''}
              onChange={(e) => setYearsExperience(e.target.value ? Number(e.target.value) : null)}
              className="flex-1 bg-transparent outline-none text-sm text-text-primary"
            />
          </Field>
          <Field label="Instagram (@handle)" id="instagram">
            <input
              value={instagramHandle ?? ''}
              onChange={(e) => setInstagramHandle(e.target.value.replace(/^@/, ''))}
              className="flex-1 bg-transparent outline-none text-sm text-text-primary"
            />
          </Field>
        </div>
      </section>

      <CriticalConfirmModal {...specialtyAction.modalProps} />
    </>
  );
}

function CredentialLockNotice({
  credentialLock,
  specialty,
}: {
  credentialLock: Initial['credential_lock'];
  specialty: string | null;
}) {
  const regLabel = getSpecialtyDefinition(specialty)?.regLabel ?? 'registro profissional';

  if (!credentialLock.locked) {
    return (
      <div className="rounded-2xl border border-[rgb(var(--color-primary-rgb)/0.18)] bg-[rgb(var(--color-primary-rgb)/0.06)] px-4 py-3 text-xs leading-relaxed text-text-muted">
        Informe seu {regLabel} quando ele estiver ativo. Ao salvar, a credencial entra em verificacao e fica bloqueada para manter a auditoria do marketplace.
      </div>
    );
  }

  const meta = getCredentialStatusMeta(credentialLock.status);
  const Icon = meta.Icon;

  return (
    <div className="rounded-2xl theme-subpanel px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest ${meta.className}`}>
          <Icon size={12} aria-hidden />
          {meta.label}
        </span>
        <span className="text-xs font-semibold text-text-primary">
          {credentialLock.type ? credentialLock.type.replace(/^BR_/, '') : regLabel}
          {credentialLock.number ? ` ${credentialLock.number}` : ''}
        </span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-text-muted">
        Credencial bloqueada para auditoria. Correcoes de {regLabel} ou especialidade passam por suporte/admin, com verificacao documental antes de aparecer no marketplace.
      </p>
    </div>
  );
}

function getCredentialStatusMeta(status: string | null) {
  switch (status) {
    case 'verified':
      return {
        label: 'Verificada',
        Icon: ShieldCheck,
        className: 'border-[rgb(var(--color-primary-rgb)/0.28)] bg-[rgb(var(--color-primary-rgb)/0.10)] text-brand-primary',
      };
    case 'pending':
      return {
        label: 'Em verificacao',
        Icon: Clock3,
        className: 'border-brand-orange/35 bg-brand-orange/10 text-brand-orange',
      };
    case 'rejected':
      return {
        label: 'Revisao necessaria',
        Icon: AlertTriangle,
        className: 'border-danger/35 bg-danger/10 text-danger',
      };
    case 'expired':
      return {
        label: 'Expirada',
        Icon: AlertTriangle,
        className: 'border-brand-orange/35 bg-brand-orange/10 text-brand-orange',
      };
    default:
      return {
        label: 'Bloqueada',
        Icon: LockKeyhole,
        className: 'border-[var(--theme-border-soft)] bg-[var(--material-control)] text-text-primary',
      };
  }
}

function Field({
  label,
  id,
  children,
  muted,
}: {
  label: string;
  id?: string;
  children: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <label className="block" id={id}>
      <span className="label-eyebrow block mb-1.5">{label}</span>
      <div className={`field-shell ${muted ? 'opacity-60' : ''}`}>{children}</div>
    </label>
  );
}
