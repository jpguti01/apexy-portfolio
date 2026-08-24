import { formatDisplayName } from '@/lib/display/name'

export function timeGreeting(date = new Date()): string {
  const spHour = parseInt(
    date.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }),
    10,
  )
  if (spHour >= 5 && spHour < 12) return 'Bom dia'
  if (spHour >= 12 && spHour < 18) return 'Boa tarde'
  return 'Boa noite'
}

export function firstName(full?: string | null): string {
  if (!full) return ''
  return formatDisplayName(full, '').trim().split(/\s+/)[0] ?? ''
}
