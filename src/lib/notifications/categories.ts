export const NOTIFICATION_CATEGORIES = [
  'appointment',
  'message',
  'payment',
  'achievement',
  'system',
  'apex',
  'gym',
  'marketplace',
] as const

export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number]

export const CATEGORY_META: Record<NotificationCategory, { label: string; icon: string }> = {
  appointment: { label: 'Consultas', icon: 'CalendarCheck' },
  message: { label: 'Mensagens', icon: 'MessageSquare' },
  payment: { label: 'Pagamentos', icon: 'CreditCard' },
  achievement: { label: 'Conquistas', icon: 'Trophy' },
  system: { label: 'Sistema', icon: 'Settings' },
  apex: { label: 'Apex IA', icon: 'Sparkles' },
  gym: { label: 'Academia', icon: 'Dumbbell' },
  marketplace: { label: 'Marketplace', icon: 'Store' },
}

export function isNotificationCategory(v: unknown): v is NotificationCategory {
  return typeof v === 'string' && (NOTIFICATION_CATEGORIES as readonly string[]).includes(v)
}
