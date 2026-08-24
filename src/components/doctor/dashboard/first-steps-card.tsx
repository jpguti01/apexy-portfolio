'use client';

import Link from 'next/link';
import { Calendar, UserPlus, IdCard, ArrowRight, Check } from 'lucide-react';

interface Props {
  hasProfileComplete: boolean;
  hasSlots: boolean;
  hasPatients: boolean;
}

export function FirstStepsCard({ hasProfileComplete, hasSlots, hasPatients }: Props) {
  if (hasPatients) return null;

  const steps = [
    {
      done: hasProfileComplete,
      label: 'Complete seu perfil público',
      hint: 'CRN, bio, foto e área de atuação',
      href: '/preferencias/perfil/identidade',
      icon: IdCard,
    },
    {
      done: hasSlots,
      label: 'Libere horários na agenda',
      hint: 'Defina quando você atende',
      href: '/agenda',
      icon: Calendar,
    },
    {
      done: false,
      label: 'Convide seu primeiro paciente',
      hint: 'Link de convite por WhatsApp ou e-mail',
      href: '/pacientes',
      icon: UserPlus,
    },
  ];

  return (
    <section
      className="relative overflow-hidden rounded-cardLg border border-brand-primary-soft-30 p-5 sm:p-6"
      style={{
        background:
          'linear-gradient(135deg, rgb(var(--color-primary-rgb) / 0.12) 0%, rgb(var(--color-primary-rgb) / 0.03) 70%)',
      }}
      aria-label="Primeiros passos"
    >
      <div className="mb-5">
        <p className="text-[10px] font-syne font-bold uppercase tracking-widest text-brand-primary">
          Primeiros passos
        </p>
        <h2 className="font-syne text-xl sm:text-2xl font-extrabold text-text-primary mt-1.5 leading-[1.15]">
          Vamos preparar o terreno pro seu primeiro paciente
        </h2>
        <p className="text-sm text-text-muted mt-1.5">
          3 passos rápidos pra começar a atender.
        </p>
      </div>

      <ul className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {steps.map((s) => {
          const Icon = s.icon;
          return (
            <li key={s.label}>
              <Link
                href={s.href}
                className="group flex flex-col gap-2 p-4 rounded-card bg-[var(--material-card)] border border-[var(--color-border)] hover:border-brand-primary-soft-40 transition-colors h-full"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="w-8 h-8 rounded-input flex items-center justify-center"
                    style={{
                      background: s.done
                        ? 'rgb(var(--color-primary-rgb) / 0.18)'
                        : 'var(--material-control)',
                    }}
                  >
                    {s.done ? (
                      <Check size={14} className="text-brand-primary" />
                    ) : (
                      <Icon size={14} className="text-text-muted" />
                    )}
                  </span>
                  <ArrowRight
                    size={14}
                    className="text-text-muted group-hover:text-brand-primary group-hover:translate-x-0.5 transition-all"
                  />
                </div>
                <div>
                  <p className="text-sm font-medium text-text-primary">{s.label}</p>
                  <p className="text-[11px] text-text-muted mt-0.5 leading-snug">{s.hint}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
