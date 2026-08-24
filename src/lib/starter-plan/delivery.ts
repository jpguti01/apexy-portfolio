import { sendMedia, sendText } from '@/lib/whatsapp/evolution';
import type { StarterPlanBundle } from './engine';

export interface StarterDeliveryReceipts {
  intro?: string;
  nutrition?: string;
  workout?: string;
  errors: string[];
}

export function normalizeWhatsAppPhone(raw: string | null | undefined, country = 'BR'): string | null {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('55') && digits.length >= 12 && digits.length <= 13) return digits;
  if (country === 'BR' && (digits.length === 10 || digits.length === 11)) return `55${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return digits;
  return null;
}

export function buildStarterWhatsAppMessage(name: string, bundle: StarterPlanBundle): string {
  const firstName = name.trim().split(/\s+/)[0] || 'você';
  return [
    `${firstName}, seu programa inicial Apexy está pronto.`,
    '',
    `Treino: nível ${bundle.trainingLevel} · ${bundle.trainingLevelName}`,
    `Alimentação: nível ${bundle.nutritionLevel} · ${bundle.nutritionLevelName}`,
    `Vigência: ${bundle.validFrom} a ${bundle.validUntil}.`,
    '',
    'Os dois PDFs chegam abaixo e também ficam disponíveis no aplicativo. Este é um ponto de partida automatizado; condições clínicas e ajustes contínuos exigem acompanhamento profissional.',
  ].join('\n');
}

export async function deliverStarterPlanOnWhatsApp(input: {
  phone: string;
  patientName: string;
  bundle: StarterPlanBundle;
  nutritionPdf: Buffer;
  workoutPdf: Buffer;
}): Promise<StarterDeliveryReceipts> {
  const receipts: StarterDeliveryReceipts = { errors: [] };

  try {
    const intro = await sendText({
      phone: input.phone,
      message: buildStarterWhatsAppMessage(input.patientName, input.bundle),
    });
    receipts.intro = intro.key.id;
  } catch (error) {
    receipts.errors.push(`intro:${error instanceof Error ? error.message : String(error)}`);
  }

  try {
    const nutrition = await sendMedia({
      phone: input.phone,
      mediaBase64: input.nutritionPdf.toString('base64'),
      mimetype: 'application/pdf',
      filename: 'apexy-plano-alimentar-30-dias.pdf',
      caption: 'Seu plano alimentar inicial Apexy · 30 dias',
      mediatype: 'document',
    });
    receipts.nutrition = nutrition.key.id;
  } catch (error) {
    receipts.errors.push(`nutrition:${error instanceof Error ? error.message : String(error)}`);
  }

  try {
    const workout = await sendMedia({
      phone: input.phone,
      mediaBase64: input.workoutPdf.toString('base64'),
      mimetype: 'application/pdf',
      filename: 'apexy-plano-treino-30-dias.pdf',
      caption: 'Seu plano de treino inicial Apexy · 30 dias',
      mediatype: 'document',
    });
    receipts.workout = workout.key.id;
  } catch (error) {
    receipts.errors.push(`workout:${error instanceof Error ? error.message : String(error)}`);
  }

  return receipts;
}

export function deliveryStatus(receipts: StarterDeliveryReceipts): 'sent' | 'partial' | 'failed' {
  const delivered = Number(Boolean(receipts.nutrition)) + Number(Boolean(receipts.workout));
  if (delivered === 2) return 'sent';
  if (delivered === 1) return 'partial';
  return 'failed';
}
