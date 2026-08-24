'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Package, Truck, ChevronDown, ChevronUp } from 'lucide-react'
import { PHYSICAL_SKUS } from '@/lib/rewards-engine/physical-skus'
import { cn } from '@/lib/utils'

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

interface Props {
  rewards: BrindeRow[]
  sectionTitle: string
  readonly?: boolean
}

export function BrindesAdminTable({ rewards, sectionTitle, readonly }: Props) {
  if (rewards.length === 0) return null
  return (
    <div className="mb-8">
      <p className="font-syne text-[10px] font-bold tracking-[0.2em] uppercase text-text-muted mb-3">
        {sectionTitle} · {rewards.length}
      </p>
      <div className="space-y-2">
        {rewards.map(r => <BrindeRow key={r.id} reward={r} readonly={readonly} />)}
      </div>
    </div>
  )
}

function BrindeRow({ reward, readonly }: { reward: BrindeRow; readonly?: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const [tracking, setTracking] = useState('')
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const sku = reward.reward_payload?.sku ?? 'unknown'
  const skuConfig = PHYSICAL_SKUS[sku]
  const shipping = reward.reward_payload?.shipping
  const profile = reward.patients?.profiles
  const isShipped = reward.status === 'shipped'

  const handleShip = () => {
    if (!tracking.trim()) {
      setError('Código de rastreio obrigatório')
      return
    }
    setError(null)
    startTransition(async () => {
      try {
        const res = await fetch(`/api/admin/rewards/${reward.id}/ship`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tracking_code: tracking.trim() }),
        })
        if (!res.ok) {
          const j = (await res.json().catch(() => ({}))) as { error?: string }
          throw new Error(j.error ?? 'Erro')
        }
        router.refresh()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro')
      }
    })
  }

  return (
    <div className={cn(
      'bg-app-bg2 border rounded-cardLg overflow-hidden',
      isShipped ? 'border-emerald-500/30' : 'border-border-subtle'
    )}>
      <div className="p-4 flex items-center gap-3">
        <div className={cn(
          'p-2.5 rounded-xl',
          isShipped ? 'bg-emerald-500/15 text-emerald-300' : 'bg-orange-500/15 text-orange-300'
        )}>
          {isShipped ? <Truck size={20} /> : <Package size={20} />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-syne text-sm font-bold text-text-primary truncate">
            {skuConfig?.label ?? sku}
          </p>
          <p className="text-xs text-text-muted truncate">
            {profile?.name ?? '(sem nome)'} · {profile?.email ?? ''}
          </p>
          {shipping?.size && (
            <p className="text-[10px] text-text-muted mt-0.5">Tamanho: {shipping.size}</p>
          )}
          {reward.external_ref && (
            <code className="inline-block mt-1 px-2 py-0.5 bg-app-bg3 text-[10px] font-mono rounded text-emerald-400">
              Rastreio: {reward.external_ref}
            </code>
          )}
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="p-2 rounded-lg hover:bg-app-bg3 text-text-muted"
        >
          {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-border-subtle p-4 space-y-2 text-xs">
          {shipping ? (
            <>
              <Detail label="Destinatário" value={shipping.recipient_name} />
              <Detail label="CEP" value={shipping.cep} />
              <Detail
                label="Endereço"
                value={`${shipping.address ?? ''}, ${shipping.number ?? ''}${shipping.complement ? ' - ' + shipping.complement : ''}`}
              />
              <Detail
                label="Bairro/Cidade/UF"
                value={`${shipping.neighborhood ?? ''} · ${shipping.city ?? ''}/${shipping.state ?? ''}`}
              />
              <Detail label="Telefone" value={shipping.phone} />
              {shipping.notes && <Detail label="Obs do paciente" value={shipping.notes} />}
              <Detail label="Resgatado em" value={shipping.submitted_at ? new Date(shipping.submitted_at).toLocaleString('pt-BR') : '—'} />
            </>
          ) : (
            <p className="text-text-muted">Paciente ainda não resgatou (sem endereço).</p>
          )}

          {!readonly && !isShipped && (
            <div className="pt-3 border-t border-border-subtle mt-3 space-y-2">
              <input
                type="text"
                value={tracking}
                onChange={(e) => setTracking(e.target.value)}
                placeholder="Código de rastreio (Correios/Loggi/etc)"
                className="inp"
              />
              {error && <p className="text-xs text-brand-red">{error}</p>}
              <button
                onClick={handleShip}
                disabled={isPending}
                className="w-full py-2 rounded-card font-syne text-xs font-bold bg-brand-primary text-on-primary hover:opacity-90 disabled:opacity-50"
              >
                {isPending ? 'Marcando...' : 'Marcar como ENVIADO'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div className="flex">
      <span className="text-text-muted w-28 flex-shrink-0">{label}:</span>
      <span className="text-text-primary">{value}</span>
    </div>
  )
}
