import Link from 'next/link';
import { Lock, ArrowRight } from 'lucide-react';

interface Props {
  feature: string;
  targetTier: 'pro' | 'master';
  title?: string;
  description?: string;
}

const DEFAULT_COPY: Record<string, { title: string; description: string }> = {
  specialist_nutrition_plan: {
    title: 'Plano alimentar profissional',
    description: 'Um especialista humano monta seu plano com base na sua evolução.',
  },
  specialist_workout_plan: {
    title: 'Plano de treino profissional',
    description: 'Treino progressivo montado pelo personal, com carga e variação.',
  },
  unlimited_nutri_chat: {
    title: 'Chat Apex ilimitado',
    description: 'Converse quantas vezes quiser com a IA sobre sua jornada.',
  },
  specialist_consultation: {
    title: 'Consulta com especialista',
    description: 'Atendimento online com nutricionista ou personal.',
  },
  inperson_consultation: {
    title: 'Consulta presencial',
    description: 'Acompanhamento presencial exclusivo do Master.',
  },
  body_composition_by_doctor: {
    title: 'Composição corporal pelo especialista',
    description: 'Avaliação de composição corporal lançada pelo profissional.',
  },
};

export function UpgradeCard({ feature, targetTier, title, description }: Props) {
  const copy = DEFAULT_COPY[feature] ?? {
    title: title ?? 'Desbloqueie esta função',
    description: description ?? '',
  };
  const tierLabel = targetTier === 'master' ? 'Master' : 'Pro';

  return (
    <div className="bg-surface border border-border-subtle rounded-card p-6 text-center">
      <div className="w-12 h-12 mx-auto rounded-full bg-gradient-to-br from-[#d4f56a]/20 to-[#9cc84a]/20 flex items-center justify-center mb-4">
        <Lock size={20} className="text-[#d4f56a]" />
      </div>
      <p className="heading-card text-lg mb-1">{copy.title}</p>
      <p className="body text-text-muted mb-5 max-w-sm mx-auto">{copy.description}</p>
      <Link href="/conta/plano" className="btn-primary inline-flex items-center gap-2">
        Conhecer {tierLabel}
        <ArrowRight size={16} />
      </Link>
    </div>
  );
}
