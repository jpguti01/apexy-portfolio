import { requirePortal } from '@/lib/auth/require'
import { createAdminClient } from '@/lib/supabase/server'
import { PHYSICAL_SKUS } from '@/lib/rewards-engine/physical-skus'
import { BrindesAdminTable } from './_components/brindes-admin-table'

interface BrindeRow {
  id: string
  patient_id: string
  reward_payload: {
    sku?: string
    shipping?: {
      recipient_name?: string
      cep?: string
      address?: string
      number?: string
      complement?: string
      neighborhood?: string
      city?: string
      state?: string
      phone?: string
      size?: string
      notes?: string
      submitted_at?: string
    }
  }
  status: string
  external_ref: string | null
  notes: string | null
  created_at: string
  patients: { id: string; profiles: { id: string; name: string | null; email: string | null } | null } | null
}

export default async function AdminBrindesPage() {
  await requirePortal('admin')

  const admin = createAdminClient()

  const { data: rewards } = await admin
    .from('patient_rewards')
    .select(`
      id, patient_id, reward_payload, status, external_ref, notes, created_at,
      patients (id, profiles (id, name, email))
    `)
    .eq('reward_type', 'physical')
    .in('status', ['pending', 'pending_shipping', 'shipped'])
    .order('created_at', { ascending: false })

  const list = (rewards ?? []) as unknown as BrindeRow[]

  const pendingShipping = list.filter(r => r.status === 'pending_shipping')
  const shipped = list.filter(r => r.status === 'shipped')
  const pendingClaim = list.filter(r => r.status === 'pending')

  // Agrupa pending_shipping por SKU pra contagem rápida
  const skuCounts: Record<string, number> = {}
  for (const r of pendingShipping) {
    const sku = r.reward_payload?.sku ?? 'unknown'
    skuCounts[sku] = (skuCounts[sku] ?? 0) + 1
  }

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-8">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-syne text-3xl font-extrabold text-text-primary">Brindes Físicos</h1>
          <p className="text-sm text-text-muted mt-1 mb-6">
            Gestão de envios. Pacientes resgatam → você processa logística → marca como enviado.
          </p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <a
            href="/api/admin/rewards/export-csv?status=pending_shipping"
            className="text-xs inline-flex items-center gap-1 rounded-input border border-brand-primary/40 bg-brand-primary/10 px-3 py-2 font-semibold text-brand-primary hover:bg-brand-primary/20"
            title="Etiquetas batch — pendingShipping"
          >
            ⬇ CSV (a enviar)
          </a>
          <a
            href="/api/admin/rewards/export-csv?status=all"
            className="text-xs inline-flex items-center gap-1 rounded-input border border-border-subtle px-3 py-2 font-medium text-text-muted hover:text-text-primary"
            title="Todos os brindes (pending/shipping/shipped)"
          >
            ⬇ CSV (tudo)
          </a>
        </div>
      </div>

      {/* Counters por SKU */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Counter label="Aguardando resgate" value={pendingClaim.length} tone="text-text-muted" />
        <Counter label="Resgatados (a enviar)" value={pendingShipping.length} tone="text-brand-primary" highlight />
        <Counter label="Enviados (total)" value={shipped.length} tone="text-emerald-400" />
        <Counter label="SKUs distintos" value={Object.keys(skuCounts).length} tone="text-text-muted" />
      </div>

      {/* Breakdown por SKU */}
      {Object.keys(skuCounts).length > 0 && (
        <div className="bg-app-bg2 border border-border-subtle rounded-cardLg p-4 mb-6">
          <p className="font-syne text-[10px] font-bold tracking-[0.2em] uppercase text-text-muted mb-3">
            Pendentes por SKU
          </p>
          <div className="space-y-2">
            {Object.entries(skuCounts).map(([sku, count]) => {
              const cfg = PHYSICAL_SKUS[sku]
              return (
                <div key={sku} className="flex items-center justify-between text-sm">
                  <span className="text-text-primary">{cfg?.label ?? sku}</span>
                  <span className="font-mono font-bold text-brand-primary">{count}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <BrindesAdminTable rewards={pendingShipping} sectionTitle="A enviar" />
      <BrindesAdminTable rewards={shipped} sectionTitle="Enviados" />
      <BrindesAdminTable rewards={pendingClaim} sectionTitle="Aguardando paciente resgatar" readonly />
    </div>
  )
}

function Counter({ label, value, tone, highlight }: { label: string; value: number; tone: string; highlight?: boolean }) {
  return (
    <div className={`bg-app-bg2 border ${highlight ? 'border-brand-primary/40' : 'border-border-subtle'} rounded-cardLg p-4`}>
      <p className="text-[10px] uppercase tracking-wide text-text-muted">{label}</p>
      <p className={`font-syne text-3xl font-extrabold mt-1 ${tone}`}>{value}</p>
    </div>
  )
}
