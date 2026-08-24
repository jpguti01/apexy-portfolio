import { BadgeCheck } from 'lucide-react';

interface Props {
  size?: 'sm' | 'md';
  className?: string;
}

export function ProfessionalBadge({ size = 'sm', className = '' }: Props) {
  const isMd = size === 'md';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium uppercase tracking-wider bg-brand-primary-soft-15 text-brand-primary border border-brand-primary-soft-40 ${
        isMd ? 'px-2.5 py-1 text-[10px]' : 'px-2 py-0.5 text-[9px]'
      } ${className}`}
      title="Conteúdo verificado de profissional cadastrado"
      aria-label="Profissional verificado"
    >
      <BadgeCheck size={isMd ? 12 : 10} />
      Profissional
    </span>
  );
}
