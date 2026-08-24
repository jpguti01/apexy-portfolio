/**
 * Webhook event catalog — arquivo puro sem dependencies server.
 *
 * Separado de webhooks.ts (que importa createAdminClient → next/headers) pra
 * permitir uso em Client Components sem quebrar build de produção.
 */

export const WEBHOOK_EVENTS = [
  { value: 'appointment.created', label: 'Consulta agendada' },
  { value: 'appointment.confirmed', label: 'Consulta confirmada (pagamento ok)' },
  { value: 'appointment.cancelled', label: 'Consulta cancelada' },
  { value: 'appointment.completed', label: 'Consulta concluída' },
  { value: 'payment.created', label: 'Pagamento gerado' },
  { value: 'payment.paid', label: 'Pagamento confirmado' },
  { value: 'payment.refunded', label: 'Pagamento estornado' },
  { value: 'patient.created', label: 'Paciente cadastrado' },
  { value: 'review.received', label: 'Avaliação recebida' },
] as const;

export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number]['value'];
