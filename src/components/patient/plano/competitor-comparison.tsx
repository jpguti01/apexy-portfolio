import { Check, Minus, X } from 'lucide-react'

type Cell = 'yes' | 'partial' | 'no'

interface ComparisonRow {
  feature: string
  apexy: Cell
  webdiet: Cell
  tecnonutri: Cell
  freeApps: Cell  // Yazio, MyFitnessPal, Diet & Saúde free tiers
  note?: string
}

interface ColumnDef {
  key: 'apexy' | 'webdiet' | 'tecnonutri' | 'freeApps'
  label: string
  sublabel: string
  highlight?: boolean
}

const COLUMNS: ColumnDef[] = [
  { key: 'apexy', label: 'Apexy', sublabel: 'Pro/Master', highlight: true },
  { key: 'webdiet', label: 'Web Diet', sublabel: 'Premium' },
  { key: 'tecnonutri', label: 'Tecnonutri', sublabel: 'Premium' },
  { key: 'freeApps', label: 'Apps grátis', sublabel: 'MyFitnessPal/Yazio' },
]

const ROWS: ComparisonRow[] = [
  {
    feature: 'Plano alimentar montado por especialista',
    apexy: 'yes',
    webdiet: 'partial',
    tecnonutri: 'no',
    freeApps: 'no',
    note: 'Apexy: já vem com a rede de especialistas. Web Diet: depende de você já ter um nutri que use a plataforma.',
  },
  {
    feature: 'Plano alimentar gerado por IA',
    apexy: 'yes',
    webdiet: 'partial',
    tecnonutri: 'partial',
    freeApps: 'yes',
  },
  {
    feature: 'Plano de treino personalizado',
    apexy: 'yes',
    webdiet: 'no',
    tecnonutri: 'no',
    freeApps: 'partial',
  },
  {
    feature: 'Especialista dedicado (mesma pessoa todo mês)',
    apexy: 'yes',
    webdiet: 'partial',
    tecnonutri: 'no',
    freeApps: 'no',
    note: 'Master: você escolhe e fala direto pelo WhatsApp.',
  },
  {
    feature: 'Chat com IA (24/7) sobre nutrição e treino',
    apexy: 'yes',
    webdiet: 'no',
    tecnonutri: 'partial',
    freeApps: 'no',
  },
  {
    feature: 'Composição corporal acompanhada',
    apexy: 'yes',
    webdiet: 'yes',
    tecnonutri: 'partial',
    freeApps: 'no',
  },
  {
    feature: 'Comunidade integrada (criar conteúdo, ganhar saves)',
    apexy: 'yes',
    webdiet: 'no',
    tecnonutri: 'no',
    freeApps: 'partial',
  },
  {
    feature: 'Sistema de tokens + recompensas reais (dias Pro grátis)',
    apexy: 'yes',
    webdiet: 'no',
    tecnonutri: 'no',
    freeApps: 'no',
    note: 'Engajar paga você de volta — não vimos isso em nenhum concorrente.',
  },
  {
    feature: 'Tiers de conquista (Iniciante → Apex Legend)',
    apexy: 'yes',
    webdiet: 'no',
    tecnonutri: 'partial',
    freeApps: 'partial',
  },
  {
    feature: 'Catálogo brasileiro com marcas reais',
    apexy: 'yes',
    webdiet: 'yes',
    tecnonutri: 'yes',
    freeApps: 'partial',
  },
  {
    feature: 'Pagamento via PIX, sem fidelidade',
    apexy: 'yes',
    webdiet: 'no',
    tecnonutri: 'no',
    freeApps: 'partial',
  },
]

export function CompetitorComparison() {
  return (
    <div>
      <div className="mb-5">
        <h2 className="font-syne text-lg font-extrabold text-text-primary">
          Como nos comparamos
        </h2>
        <p className="text-sm text-text-muted mt-1">
          Comparativo factual com os principais apps de nutrição do mercado.
        </p>
      </div>

      <div className="rounded-cardLg border border-[var(--color-border)] overflow-hidden bg-[var(--color-bg2)]">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-[var(--color-bg)]/40 border-b border-[var(--color-border)]">
                <th className="text-left px-4 py-3.5 text-[10px] uppercase tracking-widest text-text-faint font-bold">
                  Recurso
                </th>
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className="px-3 py-3.5 text-center"
                    style={
                      col.highlight
                        ? {
                            background:
                              'linear-gradient(180deg, rgb(var(--color-primary-rgb) / 0.12), rgb(var(--color-primary-rgb) / 0.04))',
                          }
                        : undefined
                    }
                  >
                    <p
                      className={`font-syne text-sm font-extrabold ${
                        col.highlight ? 'text-brand-primary' : 'text-text-primary'
                      }`}
                    >
                      {col.label}
                    </p>
                    <p className="text-[10px] text-text-muted mt-0.5 uppercase tracking-wider font-semibold">
                      {col.sublabel}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row, i) => (
                <tr
                  key={i}
                  className="border-b border-[var(--color-hairline)] last:border-b-0 hover:bg-[var(--color-bg3)]/20 transition-colors"
                >
                  <td className="px-4 py-3 text-text-primary text-[13px]">
                    <p>{row.feature}</p>
                    {row.note && (
                      <p className="text-[10px] text-text-muted mt-0.5 leading-snug">{row.note}</p>
                    )}
                  </td>
                  {COLUMNS.map((col) => (
                    <td
                      key={col.key}
                      className="text-center px-3 py-3"
                      style={
                        col.highlight
                          ? { background: 'rgb(var(--color-primary-rgb) / 0.04)' }
                          : undefined
                      }
                    >
                      <CellIcon value={row[col.key]} highlight={col.highlight ?? false} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 bg-[var(--color-bg)]/30 border-t border-[var(--color-hairline)] flex items-center justify-center gap-5 flex-wrap text-[11px] text-text-muted">
          <span className="flex items-center gap-1.5">
            <Check size={12} className="text-brand-primary" /> Tem
          </span>
          <span className="flex items-center gap-1.5">
            <Minus size={12} className="text-text-faint" /> Parcial
          </span>
          <span className="flex items-center gap-1.5">
            <X size={12} className="text-text-faint" /> Não tem
          </span>
        </div>
      </div>

      <p className="text-[11px] text-text-muted mt-3 text-center px-4">
        Comparativo baseado em informações públicas dos sites oficiais (planos premium). Atualizado em maio/2026.
      </p>
    </div>
  )
}

function CellIcon({ value, highlight }: { value: Cell; highlight: boolean }) {
  if (value === 'yes') {
    return (
      <Check
        size={18}
        strokeWidth={2.5}
        className={highlight ? 'text-brand-primary mx-auto' : 'text-text-primary mx-auto opacity-80'}
      />
    )
  }
  if (value === 'partial') {
    return <Minus size={18} strokeWidth={2.5} className="text-text-faint mx-auto opacity-60" />
  }
  return <X size={16} strokeWidth={2.2} className="text-text-faint mx-auto opacity-50" />
}
