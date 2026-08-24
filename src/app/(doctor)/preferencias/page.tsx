import Link from 'next/link';
import {
  Banknote,
  Bell,
  ChevronRight,
  Globe2,
  Lock,
  Palette,
  Plug,
  Settings,
  Sparkles,
  Tags,
  User,
} from 'lucide-react';
import { SectionFrame } from './_components/section-frame';

export default function PreferenciasIndex() {
  return (
    <SectionFrame
      title="Central de configurações"
      subtitle="Perfil, negócio, plataforma e conta em uma visão única."
      actions={
        <Link
          href="/preferencias/perfil/identidade"
          className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs"
        >
          <User size={13} />
          Meu perfil
        </Link>
      }
    >
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {PRIMARY_AREAS.map((area) => {
          const Icon = area.icon;
          return (
            <Link
              key={area.href}
              href={area.href}
              className="group min-h-[150px] rounded-card border border-[var(--color-border)] bg-surface p-5 transition-[transform,border-color,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-brand-primary/45 hover:bg-[var(--material-card)] hover:shadow-[0_18px_48px_rgba(0,0,0,0.16)]"
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <span className="grid size-10 place-items-center rounded-input border border-brand-primary/25 bg-brand-primary-soft-10 text-brand-primary">
                  <Icon size={18} strokeWidth={2.1} />
                </span>
                <ChevronRight size={16} className="text-text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary" />
              </div>
              <p className="heading-card text-base">{area.title}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-text-muted">{area.description}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {QUICK_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center gap-3 rounded-card border border-[var(--color-border)] bg-surface px-4 py-3 transition-[transform,border-color,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-brand-primary/35 hover:bg-[var(--material-control)]"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-input bg-[var(--material-control)] text-text-muted group-hover:text-brand-primary">
                <Icon size={16} strokeWidth={2} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-text-primary">{item.title}</span>
                <span className="block truncate text-[11px] text-text-muted">{item.description}</span>
              </span>
              <ChevronRight size={15} className="shrink-0 text-text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary" />
            </Link>
          );
        })}
      </div>
    </SectionFrame>
  );
}

const PRIMARY_AREAS = [
  {
    title: 'Perfil profissional',
    description: 'Identidade, foto, bio, formação, Instagram e visual de marca.',
    href: '/preferencias/perfil/identidade',
    icon: User,
  },
  {
    title: 'Marketplace',
    description: 'Vitrine pública, cidade, modalidade, slug e disponibilidade.',
    href: '/preferencias/perfil/marketplace',
    icon: Globe2,
  },
  {
    title: 'Negócio',
    description: 'Preços, carteira Apexy, PIX e repasse automático.',
    href: '/preferencias/negocio/recebimentos',
    icon: Banknote,
  },
  {
    title: 'Plataforma',
    description: 'Aparência, notificações, integrações e Apexy Connect.',
    href: '/preferencias/plataforma/aparencia',
    icon: Settings,
  },
] as const;

const QUICK_LINKS = [
  {
    title: 'Áreas de atuação',
    description: 'Tags usadas para busca e recomendação.',
    href: '/preferencias/perfil/areas',
    icon: Tags,
  },
  {
    title: 'Preços',
    description: 'Valores de consulta, retorno e reagendamento.',
    href: '/preferencias/negocio/precos',
    icon: Sparkles,
  },
  {
    title: 'Notificações',
    description: 'Canais, alertas e horários silenciosos.',
    href: '/preferencias/plataforma/notificacoes',
    icon: Bell,
  },
  {
    title: 'Integrações',
    description: 'Pixels, agenda, webhooks e embed público.',
    href: '/preferencias/plataforma/integracoes',
    icon: Plug,
  },
  {
    title: 'Aparência',
    description: 'Tema e cor de destaque da experiência.',
    href: '/preferencias/plataforma/aparencia',
    icon: Palette,
  },
  {
    title: 'Segurança',
    description: 'Senha, sessões e proteção da conta.',
    href: '/preferencias/conta/seguranca',
    icon: Lock,
  },
] as const;
