/**
 * Labels PT-BR para razões de earn de token. Compartilhado entre server actions
 * e UI client, então fica fora de actions.ts (Server Actions exigem só funções
 * async exportadas).
 */
export const REASON_LABELS: Record<string, string> = {
  checkin: 'Check-in com peso',
  comment: 'Comentário publicado',
  publish_recipe: 'Receita publicada',
  publish_workout: 'Treino publicado',
};

export function tokenReasonLabel(reason: string): string {
  return REASON_LABELS[reason] ?? 'Token recebido';
}
