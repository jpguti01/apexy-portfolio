/**
 * Apex OS — grid de 10 cards. Cada card tem um badge honesto sobre status:
 *   "shipped" → ja tem rota e UI funcional no produto
 *   "em-breve" → roadmap (sem UI hoje)
 *
 * 4 shipped (Twin/Pulse/Studio/Clinico) + 6 em-breve. Quando algo subir
 * pra producao, e so trocar o status aqui — single source of truth da
 * landing.
 */
import Link from 'next/link'
import { ApexyIconBadge, type ApexyIconTone } from '@/components/brand/apexy-icon-badge'
import {
  Activity,
  Clapperboard,
  Dna,
  Eye,
  FlaskConical,
  Globe2,
  Infinity,
  Mic2,
  Sparkles,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import { Reveal } from '../primitives/reveal'

type Status = 'shipped' | 'em-breve'

interface OsModule {
  num: string
  icon: LucideIcon
  tone: ApexyIconTone
  name: string
  category: string
  body: string
  status: Status
  href?: string
  cta?: string
}

const MODULES: OsModule[] = [
  {
    num: '01',
    icon: Dna,
    tone: 'lime',
    name: 'Apex Twin',
    category: 'Gêmeo digital',
    body: 'Aponta sinais de baixa adesão e evolução antes do paciente sumir, para você ajustar o cuidado a tempo.',
    status: 'shipped',
  },
  {
    num: '02',
    icon: Activity,
    tone: 'lime',
    name: 'Apex Pulse',
    category: 'Stream biométrico',
    body: 'Wearables e check-ins em um painel simples para enxergar rotina, sono, treino e evolução sem pedir print.',
    status: 'shipped',
  },
  {
    num: '03',
    icon: Sparkles,
    tone: 'purple',
    name: 'Apex Clínico',
    category: 'Copiloto IA',
    body: 'Organiza anamneses, planos e prescrições com IA, sempre com sua revisão antes de salvar.',
    status: 'shipped',
  },
  {
    num: '04',
    icon: Clapperboard,
    tone: 'orange',
    name: 'Apex Studio',
    category: 'Criador de conteúdo',
    body: 'Transforma uma orientação sua em posts, reels e mensagens para educar pacientes e atrair demanda.',
    status: 'shipped',
  },
  {
    num: '05',
    icon: Eye,
    tone: 'lime',
    name: 'Apex Vision',
    category: 'Visão computacional',
    body: 'Leitura de pratos e fotos para revisar macros, aderência e ajustes sem conversa perdida.',
    status: 'shipped',
    href: '/apex-os?module=vision#vision',
    cta: 'Abrir Vision',
  },
  {
    num: '06',
    icon: Trophy,
    tone: 'gold',
    name: 'Apex Squad',
    category: 'Multiplayer fitness',
    body: 'Aulas, desafios e grupos acompanhados em tempo real para aumentar presença e retenção.',
    status: 'shipped',
    href: '/apex-os?module=squad#squad',
    cta: 'Abrir Squad',
  },
  {
    num: '07',
    icon: Mic2,
    tone: 'purple',
    name: 'Apex Whisper',
    category: 'Coach por voz',
    body: 'Check-ins e apoio por voz em PT-BR para o paciente registrar sem fricção.',
    status: 'shipped',
    href: '/apex-os?module=whisper#whisper',
    cta: 'Abrir Whisper',
  },
  {
    num: '08',
    icon: FlaskConical,
    tone: 'orange',
    name: 'Apex Genome',
    category: 'Genética + nutrição',
    body: 'Exames, marcadores, condutas revisáveis e reexames em um histórico seguro.',
    status: 'shipped',
    href: '/apex-os?module=genome#genome',
    cta: 'Abrir Genome',
  },
  {
    num: '09',
    icon: Globe2,
    tone: 'lime',
    name: 'Marketplace 2.0',
    category: 'Matchmaking IA',
    body: 'Quiz rápido aproxima pacientes de profissionais com boa combinação de objetivo, rotina e perfil.',
    status: 'em-breve',
  },
  {
    num: '10',
    icon: Infinity,
    tone: 'purple',
    name: 'Apex Loop',
    category: 'Camada de integração',
    body: 'Agenda, dados e atendimento conectados para cada interação deixar o cuidado mais preciso.',
    status: 'em-breve',
  },
]

export function ApexOsSection() {
  return (
    <section
      id="os"
      className="px-6 md:px-12 py-24 md:py-36 border-t border-[var(--color-border)]"
    >
      <Reveal>
        <p className="font-syne text-[11px] font-bold uppercase tracking-[0.18em] text-text-muted mb-6">
          Apex OS
        </p>
      </Reveal>
      <Reveal delay={0.05}>
        <h2 className="font-syne font-extrabold text-[36px] md:text-[64px] leading-[0.98]">
          Toda a operação.{' '}
          <br />
          Um só fluxo.
        </h2>
      </Reveal>
      <Reveal delay={0.1}>
        <p className="mt-6 max-w-2xl text-base md:text-lg text-text-muted leading-relaxed">
          Não é mais uma tela para cuidar. É a camada que une venda, atendimento, cobrança e
          acompanhamento para o paciente sentir continuidade do primeiro clique ao resultado.
        </p>
      </Reveal>

      <div className="mt-16 md:mt-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
        {MODULES.map((mod, i) => (
          <Reveal key={mod.num} delay={0.05 + (i % 5) * 0.05}>
            <ModuleCard mod={mod} />
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function ModuleCard({ mod }: { mod: OsModule }) {
  const dim = mod.status === 'em-breve'
  const card = (
    <article
      className={
        'relative h-full rounded-card border bg-[var(--material-card)] p-5 transition-all ' +
        (dim
          ? 'border-dashed border-[var(--color-border)]'
          : 'border-[var(--color-border)] hover:-translate-y-1 hover:border-brand-primary-soft-30 hover:shadow-[0_18px_60px_rgb(var(--color-primary-rgb)/0.12)]')
      }
    >
      <div className="flex items-start justify-between mb-3">
        <ApexyIconBadge icon={mod.icon} tone={mod.tone} size="md" />
        <span className="font-mono text-[10px] text-text-faint">{mod.num}</span>
      </div>
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-text-muted mb-1">
        {mod.category}
      </p>
      <h3 className="font-syne font-bold text-lg leading-tight text-text-primary mb-2">
        {mod.name}
      </h3>
      <p className="text-[12.5px] text-text-muted leading-relaxed">{mod.body}</p>
      <div className="mt-3">
        {mod.status === 'shipped' ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wide font-bold rounded-full px-2 py-0.5 bg-brand-primary-soft-15 text-brand-primary">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-brand-primary" />
              Disponível
            </span>
            {mod.cta && (
              <span className="text-[10px] font-bold uppercase tracking-wide text-text-primary opacity-80">
                {mod.cta} -&gt;
              </span>
            )}
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wide font-medium rounded-full px-2 py-0.5 bg-[var(--material-control)] text-text-muted border border-[var(--color-border)]">
            Roadmap
          </span>
        )}
      </div>
    </article>
  )

  if (!mod.href) return card

  return (
    <Link href={mod.href} className="block h-full rounded-card focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/70">
      {card}
    </Link>
  )
}
