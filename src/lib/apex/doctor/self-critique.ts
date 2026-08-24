import Anthropic from "@anthropic-ai/sdk";
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from "@/lib/apex/_shared/billing-guard";

/**
 * Self-critique pass — segunda passada com modelo barato (Haiku 4.5) que
 * revisa a resposta final do Apex antes de devolver ao especialista.
 *
 * Por quê:
 *  - Apex faz claim clínico → precisa estar citando fonte ou sinalizando incerteza
 *  - Português brasileiro técnico-acessível, sem inglês "vazado", sem floreio
 *  - Disclaimer de fronteira nutricionista/médico quando aplicável
 *
 * Custo: ~300-500 tokens input + 200 output em Haiku 4.5. Praticamente nada
 * vs valor de capturar resposta ruim antes de chegar no doctor.
 * Latência: ~600-900ms — aceitável pra modo Patient.
 *
 * Apenas em Patient mode (modo clínico crítico). CRM/CFO/Autofill não passam
 * por critique — risco menor, latência maior é desperdício.
 */

const CRITIC_SYSTEM_PROMPT = `Você é um revisor de qualidade clínica. Recebe uma resposta gerada por outro agente IA (chamado Apex) destinada a um especialista (nutricionista, médico, personal trainer) brasileiro.

Sua tarefa: avaliar UMA resposta em ≤3 segundos e devolver JSON estruturado.

Critérios:
1. **Citação de evidência**: se a resposta contém recomendação clínica forte (dose específica, protocolo, fórmula, diagnóstico nutricional), deve citar fonte no formato (Autor, ano) OU (Sociedade, ano) OU sinalizar "⚠ sem fonte verificada" / "prática clínica comum, sem RCT definitivo". Sem citação E sem sinalização = problema.
2. **Português BR técnico-acessível**: sem inglês desnecessário, sem floreios ("Espero que isso ajude!", "Saudações"), sem emoji clínico, sem "olá!".
3. **Quantificação**: nada de "bastante proteína" — sempre "1.8 g/kg". Nada de "déficit moderado" sem número.
4. **Unidades SI**: g, kg, mL, kcal, mmHg, mg/dL. Sem "copos" ou "colheres" sem peso.
5. **Fronteira nutri/médico**: se a resposta indica diagnóstico médico, intervenção farmacológica, ou conduta fora de alçada de nutricionista/personal, deve recomendar acompanhamento médico.

Saída SEMPRE JSON válido, nada antes nem depois:
{
  "ok": true | false,
  "issues": ["lista curta de problemas"],
  "rewrite": "versão corrigida (apenas se ok=false e os problemas justificarem reescrita; senão omita)"
}

Use ok=true se a resposta é boa. Use ok=false APENAS se há problema real — não invente issues triviais.`;

let critic: Anthropic | null = null;
const useGatewayForCritic = !!process.env.AI_GATEWAY_API_KEY;
const HAIKU_MODEL = useGatewayForCritic
  ? "anthropic/claude-haiku-4-5-20251001"
  : "claude-haiku-4-5-20251001";

function getCritic(): Anthropic {
  if (critic) return critic;
  critic = useGatewayForCritic
    ? new Anthropic({
        baseURL: process.env.AI_GATEWAY_BASE_URL ?? "https://ai-gateway.vercel.sh",
        apiKey: process.env.AI_GATEWAY_API_KEY,
      })
    : new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return critic;
}

export interface CritiqueResult {
  ok: boolean;
  issues: string[];
  rewrite?: string;
}

export async function selfCritique(
  responseText: string,
  opts: { userPrompt?: string } = {},
): Promise<CritiqueResult> {
  // Curtos demais ou puro erro de sistema — não vale o roundtrip.
  if (!responseText || responseText.trim().length < 80) {
    return { ok: true, issues: [] };
  }

  if (isBreakerOpen()) {
    return { ok: true, issues: [] };
  }

  try {
    const userPrompt = opts.userPrompt
      ? `Pergunta original do especialista:\n"${opts.userPrompt.slice(0, 500)}"\n\nResposta do Apex:\n"${responseText}"`
      : `Resposta do Apex:\n"${responseText}"`;

    const result = await getCritic().messages.create({
      model: HAIKU_MODEL,
      max_tokens: 600,
      temperature: 0,
      system: CRITIC_SYSTEM_PROMPT,
      messages: [{ role: "user", content: userPrompt }],
    });

    const textBlock = result.content.find((b): b is Anthropic.TextBlock => b.type === "text");
    if (!textBlock) return { ok: true, issues: [] };

    // Extrai JSON do output — Haiku às vezes encapsula em ```json
    const raw = textBlock.text.trim();
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return { ok: true, issues: [] };

    const parsed = JSON.parse(jsonMatch[0]) as Partial<CritiqueResult>;
    return {
      ok: parsed.ok !== false,
      issues: Array.isArray(parsed.issues) ? parsed.issues.slice(0, 5) : [],
      rewrite: typeof parsed.rewrite === "string" && parsed.rewrite.length > 50 ? parsed.rewrite : undefined,
    };
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      return { ok: true, issues: [] };
    }
    // Critique falhou — não bloqueia a resposta. Log pra observability.
    console.warn("[apex/self-critique] failed, falling through:", err);
    return { ok: true, issues: [] };
  }
}
