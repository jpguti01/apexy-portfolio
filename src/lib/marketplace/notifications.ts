// src/lib/marketplace/notifications.ts
import { sendText } from "@/lib/whatsapp/evolution";

function brl(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR");
}

interface DoctorContact { phone: string; }

export async function notifyBundleActivated(opts: {
  patientPhone: string;
  patientName: string;
  doctors: DoctorContact[];
  endDate: string;
  totalCents: number;
}): Promise<void> {
  try {
    await sendText({
      phone: opts.patientPhone,
      message:
        `Sua equipe Apex tá ativa!\n\n` +
        `Você tem acesso até ${fmtDate(opts.endDate)}.\n` +
        `Próxima cobrança será ${brl(opts.totalCents)}.\n\n` +
        `Abra o app pra começar.`,
    });
  } catch (err) {
    console.warn("[bundle notifications] patient activation failed (non-fatal)", err);
  }

  for (const d of opts.doctors) {
    try {
      await sendText({
        phone: d.phone,
        message:
          `Novo paciente na sua equipe Apex: ${opts.patientName}.\n\n` +
          `Acesse o app pra ver o perfil.`,
      });
    } catch (err) {
      console.warn("[bundle notifications] doctor activation failed (non-fatal)", err);
    }
  }
}

export async function notifyRenewalReminder(opts: {
  patientPhone: string;
  patientName: string;
  amountCents: number;
  pixCopyPaste: string;
}): Promise<void> {
  try {
    await sendText({
      phone: opts.patientPhone,
      message:
        `Oi ${opts.patientName}! Sua mensalidade Apex vence em 3 dias (${brl(opts.amountCents)}).\n\n` +
        `Código PIX:\n${opts.pixCopyPaste}\n\nObrigado!`,
    });
  } catch (err) {
    console.warn("[bundle notifications] renewal reminder failed (non-fatal)", err);
  }
}

export async function notifyPastDueCanceled(opts: {
  patientPhone: string;
  patientName: string;
}): Promise<void> {
  try {
    await sendText({
      phone: opts.patientPhone,
      message:
        `Oi ${opts.patientName}, sua equipe Apex foi pausada por falta de pagamento.\n\n` +
        `Pra reativar, acesse o marketplace e refaça seu plano.`,
    });
  } catch (err) {
    console.warn("[bundle notifications] cancel notification failed (non-fatal)", err);
  }
}
