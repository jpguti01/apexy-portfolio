import crypto from "crypto";
import type { ApexUserContext, SupabaseAdminClient } from "./types";

/**
 * Verifica se o paciente pertence ao doctor logado.
 *
 * Why: a LLM recebe `patient_id` da entrada do usuário (texto livre ou
 * autocomplete da UI) e passa pra tools de write. Sem checagem aqui, um
 * prompt injection ou hallucination que mande UUID de outro doctor escreveria
 * no chart errado (#3 do audit P0).
 *
 * - `admin` passa sempre (overrider operacional).
 * - `doctor` precisa de match `patients.assigned_doctor_id = user.doctorId`.
 */
export async function assertPatientOwnership(
  supabase: SupabaseAdminClient,
  patientId: string,
  user: ApexUserContext,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!patientId || typeof patientId !== "string") {
    return { ok: false, reason: "patient_id ausente ou inválido" };
  }
  if (user.role === "admin") return { ok: true };
  if (!user.doctorId) return { ok: false, reason: "Doctor sem perfil vinculado" };

  const { data, error } = await supabase
    .from("patients")
    .select("id, assigned_doctor_id")
    .eq("id", patientId)
    .maybeSingle();

  if (error) return { ok: false, reason: `Erro consultando paciente: ${error.message}` };
  if (!data) return { ok: false, reason: "Paciente não encontrado" };
  if (data.assigned_doctor_id !== user.doctorId) {
    return { ok: false, reason: "Paciente não pertence ao especialista" };
  }
  return { ok: true };
}

/**
 * HMAC-SHA256 do checkpoint serializado.
 *
 * Why: o checkpoint trafega via cliente entre o turno do pending e o
 * resume. Sem assinatura, qualquer usuário com sessão válida poderia
 * injetar `tool_use` arbitrário e bypassar o approval gate.
 *
 * Secret vem de APEX_CHECKPOINT_SECRET (≥32 chars).
 *  - Em **prod** (NODE_ENV=production): ausência da env → THROW no primeiro uso.
 *    Não permite degradar pra fallback público (o fallback estaria visível
 *    no código-fonte do repo, anulando o HMAC).
 *  - Em **dev/test**: usa fallback fixo + WARN. Aceitável só localmente.
 */
const SECRET_ENV = "APEX_CHECKPOINT_SECRET";
const DEV_FALLBACK = "apex-dev-fallback-checkpoint-secret-rotate-me";
let warnedMissingSecret = false;

function getSecret(): string {
  const fromEnv = process.env[SECRET_ENV];
  if (fromEnv && fromEnv.length >= 32) return fromEnv;

  // Em produção: hard-fail. Não permite que o sistema rode com HMAC quebrado.
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      `[apex/security] ${SECRET_ENV} não configurada (ou < 32 chars) em produção. ` +
      `Gere com 'node -e "console.log(require(\\"crypto\\").randomBytes(48).toString(\\"base64\\"))"' ` +
      `e configure em Vercel → Settings → Environment Variables (Production + Preview).`,
    );
  }

  if (!warnedMissingSecret) {
    console.warn(
      `[apex/security] ${SECRET_ENV} ausente em dev — usando fallback INSEGURO. ` +
      `Em produção isso seria erro fatal.`,
    );
    warnedMissingSecret = true;
  }
  return DEV_FALLBACK;
}

export function signCheckpoint(payload: unknown): string {
  const json = JSON.stringify(payload);
  return crypto.createHmac("sha256", getSecret()).update(json).digest("base64url");
}

export function verifyCheckpoint(payload: unknown, signature: string): boolean {
  if (!signature || typeof signature !== "string") return false;
  const expected = signCheckpoint(payload);
  if (expected.length !== signature.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}
