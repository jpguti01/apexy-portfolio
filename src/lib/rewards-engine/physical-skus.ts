/**
 * Catálogo de SKUs físicos. Add novos aqui sem migration — apenas
 * deploy de código.
 */
export interface PhysicalSku {
  id: string
  label: string
  description: string
  needsSize: boolean
  /** Cooldown em dias entre solicitações do mesmo SKU pelo mesmo paciente. */
  cooldownDays: number
  unitCostBRL?: number  // referência interna pra forecast
}

export const PHYSICAL_SKUS: Record<string, PhysicalSku> = {
  'apex-bottle-v1': {
    id: 'apex-bottle-v1',
    label: 'Garrafa Térmica Apex',
    description: 'Garrafa 750ml com logo Apex. Aço inox, parede dupla.',
    needsSize: false,
    cooldownDays: 90,
    unitCostBRL: 45,
  },
  'apex-kit-legend-v1': {
    id: 'apex-kit-legend-v1',
    label: 'Kit Apex Legend',
    description: 'Camiseta dry-fit + caderno premium + pacote de adesivos.',
    needsSize: true,
    cooldownDays: 90,
    unitCostBRL: 120,
  },
}

export type ShirtSize = 'P' | 'M' | 'G' | 'GG' | 'XGG'

/**
 * Schema do shipping_info que vai dentro de reward_payload.shipping
 * quando paciente preenche o RewardClaimDialog.
 */
export interface ShippingInfo {
  recipient_name: string
  cep: string
  address: string
  number: string
  complement?: string
  neighborhood: string
  city: string
  state: string  // UF (2 chars)
  phone: string
  size?: ShirtSize
  notes?: string
  submitted_at: string  // ISO
}
