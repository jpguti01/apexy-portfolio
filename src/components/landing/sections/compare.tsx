/**
 * Comparison table — alternativas vs Apexy. Stack alinhado com produto
 * real (AbacatePay PIX, Junction wearables, marketplace via /nutricionistas).
 * Numeros e cobertura de features sao honestos pro estado atual.
 */
type Cell = { kind: 'no' | 'yes' | 'partial'; text: string }
type Row = { feature: string; planilha: Cell; apps: Cell; apexy: Cell }

const ROWS: Row[] = [
  {
    feature: 'Cobrança automática',
    planilha: { kind: 'no', text: 'Manual' },
    apps: { kind: 'yes', text: 'Sim' },
    apexy: { kind: 'yes', text: 'AbacatePay · PIX instantâneo' },
  },
  {
    feature: 'Acompanhamento contínuo',
    planilha: { kind: 'no', text: 'Depende de você' },
    apps: { kind: 'partial', text: 'Parcial' },
    apexy: { kind: 'yes', text: 'Check-ins + alertas' },
  },
  {
    feature: 'Conteúdo e relacionamento',
    planilha: { kind: 'no', text: 'Você' },
    apps: { kind: 'no', text: 'Não' },
    apexy: { kind: 'partial', text: 'Apex Studio' },
  },
  {
    feature: 'Entrada de pacientes',
    planilha: { kind: 'no', text: 'Indicação' },
    apps: { kind: 'partial', text: 'Listagem genérica' },
    apexy: { kind: 'yes', text: 'Match por objetivo e rotina' },
  },
  {
    feature: 'Dados de evolução',
    planilha: { kind: 'no', text: 'Não' },
    apps: { kind: 'partial', text: 'Limitado' },
    apexy: { kind: 'yes', text: 'Wearables + histórico' },
  },
  {
    feature: 'Mensalidade',
    planilha: { kind: 'yes', text: 'Grátis' },
    apps: { kind: 'no', text: 'R$ 99–249' },
    apexy: { kind: 'yes', text: 'Pro R$79 · Master R$199' },
  },
]

import { Reveal } from '../primitives/reveal'

export function CompareSection() {
  return (
    <section className="px-6 md:px-12 py-24 md:py-36 border-t border-[var(--color-border)]">
      <Reveal>
        <p className="font-syne text-[11px] font-bold uppercase tracking-[0.18em] text-text-muted mb-6">
          vs alternativas
        </p>
      </Reveal>
      <Reveal delay={0.05}>
        <h2 className="font-syne font-extrabold text-[36px] md:text-[64px] leading-[0.98]">
          Por que trocar{' '}
          <br />
          improviso por operação.
        </h2>
      </Reveal>

      <Reveal delay={0.1}>
        <div className="mt-16 md:mt-20 rounded-cardLg border border-[var(--color-border)] overflow-hidden bg-[var(--material-card)]">
        <div className="hidden md:grid grid-cols-[1.4fr_1fr_1fr_1.2fr] text-xs font-syne uppercase tracking-wider text-text-muted border-b border-[var(--color-border)]">
          <Header>Recurso</Header>
          <Header>WhatsApp + planilha</Header>
          <Header>Apps tradicionais</Header>
          <Header className="bg-brand-primary-soft-10 text-brand-primary">Apexy</Header>
        </div>

        {ROWS.map((row, i) => (
          <div
            key={row.feature}
            className={
              'grid grid-cols-1 md:grid-cols-[1.4fr_1fr_1fr_1.2fr] ' +
              (i ? 'border-t border-[var(--color-border)]' : '')
            }
          >
            <div className="px-5 py-4 text-sm font-medium text-text-primary md:border-r md:border-[var(--color-border)]">
              {row.feature}
            </div>
            <CellRender cell={row.planilha} mobileLabel="WhatsApp + planilha" />
            <CellRender cell={row.apps} mobileLabel="Apps tradicionais" />
            <CellRender cell={row.apexy} mobileLabel="Apexy" emphasis />
          </div>
        ))}
        </div>
      </Reveal>
    </section>
  )
}

function Header({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={'px-5 py-3.5 ' + (className ?? '')}>{children}</div>
}

function CellRender({
  cell,
  mobileLabel,
  emphasis,
}: {
  cell: Cell
  mobileLabel: string
  emphasis?: boolean
}) {
  const tone =
    cell.kind === 'yes'
      ? emphasis
        ? 'text-brand-primary font-medium'
        : 'text-text-primary'
      : cell.kind === 'partial'
        ? 'text-text-primary'
        : 'text-text-faint'
  const icon = cell.kind === 'yes' ? '✓' : cell.kind === 'partial' ? '~' : '×'
  return (
    <div
      className={
        'px-5 py-4 text-sm md:border-r md:border-[var(--color-border)] last:border-r-0 flex items-center gap-2 ' +
        (emphasis ? 'bg-brand-primary-soft-5 ' : '')
      }
    >
      <span className="md:hidden font-mono text-[10px] uppercase text-text-muted mr-auto">
        {mobileLabel}
      </span>
      <span className={'font-mono text-xs ' + (cell.kind === 'no' ? 'text-text-faint' : 'text-brand-primary')}>
        {icon}
      </span>
      <span className={tone}>{cell.text}</span>
    </div>
  )
}
