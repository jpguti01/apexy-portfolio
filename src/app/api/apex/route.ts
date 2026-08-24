import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/server";

// Runtime e duração explícitos pra Vercel:
// - "nodejs": usamos crypto (HMAC), fs (knowledge loader) e leitura XLSX que NÃO
//   funcionam em Edge runtime.
// - maxDuration 300s: agentic loop pode iterar até 10x, cada um com chamada
//   Anthropic (5-15s) + tools + self-critique (Haiku). 60s default seria
//   insuficiente em conversas complexas com múltiplos tool_use intermediários.
export const runtime = "nodejs";
export const maxDuration = 300;
import { requireRoleApi } from "@/lib/auth/require";
import { effectiveTier, type Tier } from "@/lib/tiers";
import readXlsxFile from "read-excel-file/node";
import { getToolsForScope, getToolDefinitions, APPROVAL_TOOL_NAMES } from "@/lib/apex/doctor/tools/registry";
import type { ApexTool } from "@/lib/apex/doctor/tools/types";
import { buildContextForRef } from "@/lib/apex/doctor/context/registry";
import type { ContextRef } from "@/lib/apex/doctor/context/types";
import { logApexAudit } from "@/lib/apex/doctor/audit";
import { buildSystemPrompt } from "@/lib/apex/doctor/system-prompt";
import { detectClinicalRedFlag } from "@/lib/clinical/safety";
import { normalizeLocale } from "@/i18n/ai-language";
import { LOCALE_COOKIE, ROUTE_LOCALE_HEADER } from "@/i18n/config";
import { signCheckpoint, verifyCheckpoint } from "@/lib/apex/doctor/security";
import { selfCritique } from "@/lib/apex/doctor/self-critique";
import { getBreakerOpenUntil, isAnthropicBillingError, openBreaker } from "@/lib/apex/_shared/billing-guard";
import type { ApexUserContext, SupabaseAdminClient } from "@/lib/apex/doctor/types";
import {
  compactApexHistory,
  needsClinicalCritique,
  parseApexRequestMode,
  requestPromptScope,
  requestToolScope,
  type ApexRequestMode,
} from "@/lib/apex/request-optimization";

const FREE_DAILY_LIMIT = 10;
const MAX_APEX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_EXTRACTED_FILE_CHARS = 200_000;
const ALLOWED_APEX_FILE_EXTENSIONS = new Set(['pdf', 'xlsx', 'csv', 'txt', 'md', 'json']);

function spreadsheetCellText(value: unknown): string {
  if (value == null) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value !== 'object') return String(value);
  return JSON.stringify(value);
}

function csvCell(value: unknown): string {
  const text = spreadsheetCellText(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
const PROVIDER_BILLING_BASE_MESSAGE =
  "O Apex esta temporariamente sem creditos no provedor de IA (Anthropic). " +
  "Seu saldo/rewards da Apexy continua disponivel; para reativar o chat, adicione creditos em " +
  "https://console.anthropic.com/settings/billing.";

class ApexProviderBillingError extends Error {
  constructor(message = getProviderBillingMessage()) {
    super(message);
    this.name = "ApexProviderBillingError";
  }
}

class ApexProviderConfigurationError extends Error {
  constructor() {
    super(
      "A IA nao esta configurada no servidor. Configure ANTHROPIC_API_KEY ou AI_GATEWAY_API_KEY na Vercel.",
    );
    this.name = "ApexProviderConfigurationError";
  }
}

function getProviderBillingMessage(): string {
  const openUntil = getBreakerOpenUntil();
  if (openUntil <= 0) return PROVIDER_BILLING_BASE_MESSAGE;

  const minutes = Math.max(1, Math.ceil((openUntil - Date.now()) / 60_000));
  return `${PROVIDER_BILLING_BASE_MESSAGE}\n\nTentarei novamente em aproximadamente ${minutes} min depois que os creditos forem recarregados.`;
}

function isProviderBillingError(err: unknown): boolean {
  return err instanceof ApexProviderBillingError || isAnthropicBillingError(err);
}

function isProviderConfigurationError(err: unknown): err is ApexProviderConfigurationError {
  return err instanceof ApexProviderConfigurationError;
}

function formatApexErrorMessage(err: unknown): string {
  if (isProviderBillingError(err)) return getProviderBillingMessage();
  if (isProviderConfigurationError(err)) return err.message;
  const providerMessage = formatProviderOperationalError(err);
  if (providerMessage) return providerMessage;

  const isDev = process.env.NODE_ENV !== "production";
  return isDev
    ? `[DEV] ${err instanceof Error ? err.message : String(err)}`
    : "Erro interno do servidor";
}

/**
 * Cliente Anthropic com suporte opcional a Vercel AI Gateway.
 *
 * Se AI_GATEWAY_API_KEY estiver setada, redireciona via Gateway:
 * observability, fallback declarativo, rate limit unificado.
 * Sem essa env, segue direto pro Anthropic API com ANTHROPIC_API_KEY.
 *
 * Doc oficial: https://vercel.com/docs/ai-gateway/sdks-and-apis/anthropic-messages-api
 *  - baseURL: 'https://ai-gateway.vercel.sh' (SEM /v1/anthropic — o SDK
 *    Anthropic já adiciona /v1/messages na URL final, e o Gateway roteia
 *    via prefixo no model name).
 *  - model: 'anthropic/<nome>' via Gateway. Direto Anthropic: só '<nome>'.
 */
const DIRECT_SONNET_MODEL = process.env.APEX_MODEL ?? "claude-sonnet-4-6";
const DIRECT_SONNET_FALLBACK_MODEL = process.env.APEX_FALLBACK_MODEL ?? "claude-sonnet-4-5";
const GATEWAY_SONNET_MODEL = toGatewayModel(DIRECT_SONNET_MODEL);
const useGateway = !!process.env.AI_GATEWAY_API_KEY;
const gatewayAnthropic = useGateway
  ? new Anthropic({
      baseURL: process.env.AI_GATEWAY_BASE_URL ?? "https://ai-gateway.vercel.sh",
      apiKey: process.env.AI_GATEWAY_API_KEY,
    })
  : null;
const directAnthropic = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

const SONNET_MODEL = gatewayAnthropic ? GATEWAY_SONNET_MODEL : DIRECT_SONNET_MODEL;

function primaryAnthropicClient(): Anthropic {
  const client = gatewayAnthropic ?? directAnthropic;
  if (!client) throw new ApexProviderConfigurationError();
  return client;
}

function shouldFallbackToDirectAnthropic(hasStreamedText: boolean): boolean {
  return !!gatewayAnthropic && !!directAnthropic && !hasStreamedText;
}

function summarizeProviderError(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

function toGatewayModel(model: string): string {
  return model.startsWith("anthropic/") ? model : `anthropic/${model}`;
}

function directModelFromGateway(model: string): string {
  return model.replace(/^anthropic\//, "");
}

function providerStatus(err: unknown): number | undefined {
  return typeof err === "object" && err !== null && "status" in err
    ? Number((err as { status?: unknown }).status)
    : undefined;
}

function providerMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "object" && err !== null && "error" in err) {
    const nested = (err as { error?: { message?: unknown } }).error?.message;
    if (typeof nested === "string") return nested;
  }
  return String(err);
}

function isProviderModelError(err: unknown): boolean {
  const status = providerStatus(err);
  const message = providerMessage(err).toLowerCase();
  return (
    (status === 400 || status === 404) &&
    (message.includes("model") || message.includes("not_found_error") || message.includes("not found"))
  );
}

function formatProviderOperationalError(err: unknown): string | null {
  const status = providerStatus(err);
  const message = providerMessage(err).toLowerCase();

  if (status === 401) {
    return "A IA esta com a chave do provedor invalida ou expirada. Verifique ANTHROPIC_API_KEY/AI_GATEWAY_API_KEY na Vercel e faça novo deploy.";
  }
  if (status === 403) {
    return "A IA esta sem permissao no provedor para este modelo. Verifique permissoes da chave ou ajuste APEX_MODEL.";
  }
  if (status === 429 || message.includes("rate limit")) {
    return "A IA atingiu limite temporario do provedor. Tente novamente em alguns instantes; se persistir, aumente o limite do provedor.";
  }
  if (isProviderModelError(err)) {
    return "O modelo de IA configurado nao esta disponivel para esta chave. Ajuste APEX_MODEL/APEX_FALLBACK_MODEL na Vercel.";
  }
  if (status && status >= 500) {
    return "O provedor de IA esta instavel no momento. A tentativa foi registrada; tente novamente em instantes.";
  }
  return null;
}

async function resolveApexUserContext(
  userId: string,
  profile: { id: string; role: string; locale: string | null },
  supabase: SupabaseAdminClient,
  requestLocale?: string | null,
): Promise<ApexUserContext | null> {
  if (!profile || !profile.role) return null;
  if (profile.role !== "doctor" && profile.role !== "admin") return null;

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();

  return {
    userId,
    profileId: profile.id,
    role: profile.role as "doctor" | "admin",
    doctorId: doctor?.id ?? null,
    locale: normalizeLocale(requestLocale ?? profile.locale),
  };
}

function parseHistory(raw: unknown): Array<{ role: string; content: string }> {
  return compactApexHistory(raw);
}

function parseEntityRef(body: { patient_id?: string; entity_ref?: ContextRef }): ContextRef | null {
  if (body.entity_ref && typeof body.entity_ref.id === "string" && body.entity_ref.type) {
    return body.entity_ref;
  }
  if (body.patient_id) {
    return { type: "patient", id: body.patient_id };
  }
  return null;
}

type PendingAction = { id: string; tool: string; tool_label: string; input: Record<string, unknown>; summary: string };
type Checkpoint = {
  messages: Anthropic.MessageParam[];
  actions_taken: string[];
  entity_ref: ContextRef | null;
  apex_mode?: ApexRequestMode;
};

/**
 * Lookup de tool restrita ao set permitido pro user atual.
 *
 * Why: usar findToolByName(ALL_TOOLS) bypassa o RBAC — uma tool_use injetado
 * pelo modelo (via prompt injection) ou pelo checkpoint (resume) seria
 * executado mesmo fora da role permitida (#1 do audit P0).
 */
function findAllowedTool(name: string, userTools: ApexTool[]): ApexTool | undefined {
  return userTools.find((t) => t.definition.name === name);
}

/**
 * Helper SSE — abre um stream `text/event-stream` e expõe `send(type, data)`
 * pra emitir eventos JSON-encoded. Cliente lê via fetch + ReadableStream.
 *
 * Tipos de evento usados pelo Apex:
 *   - delta:   incremental text { text: string }
 *   - replace: substituição completa do texto streamado (self-critique aplicou rewrite)
 *   - pending: ações aguardando approval do doctor
 *   - done:    fim do turno (envia actions_taken final)
 *   - error:   erro inesperado
 *   - daily_limit / auth_error: estados especiais de rejeição
 */
type SSESend = (type: string, data?: Record<string, unknown>) => void;

function createSSEResponse(
  handler: (send: SSESend) => Promise<void>,
  init?: { status?: number },
): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send: SSESend = (type, data) => {
        const payload = JSON.stringify({ type, ...(data ?? {}) });
        controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
      };
      try {
        await handler(send);
      } catch (err) {
        if (isProviderBillingError(err)) {
          console.warn("[apex/sse] provider billing unavailable", err instanceof Error ? err.message : err);
        } else {
          console.error("[apex/sse] handler error", err);
        }
        try {
          // Billing do provedor precisa aparecer com mensagem acionavel; outros erros seguem o fluxo dev/prod.
          send("error", { message: formatApexErrorMessage(err) });
        } catch { /* stream já fechado */ }
      } finally {
        try { controller.close(); } catch { /* já fechado */ }
      }
    },
  });
  return new Response(stream, {
    status: init?.status ?? 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      // Vercel/CDN: desabilita buffer pra deltas chegarem em tempo real
      "X-Accel-Buffering": "no",
    },
  });
}

/**
 * Chama Anthropic com streaming, forwardando text_deltas via callback opcional.
 *
 * Retorna o Message completo (igual a messages.create()) pra o loop processar
 * tool_use / end_turn sem mudar de shape. O streaming é puramente sobre UX —
 * quando vier texto, o cliente já vê chegar token-a-token.
 *
 * Em turnos com tool_use, nada é forwardado (não há texto pro user ver — o
 * modelo está decidindo qual tool chamar).
 */
async function callAnthropicWithStream(
  params: Anthropic.MessageCreateParamsNonStreaming,
  onTextDelta?: (text: string) => void,
): Promise<Anthropic.Message> {
  if (getBreakerOpenUntil() > 0) {
    throw new ApexProviderBillingError();
  }

  let hasStreamedText = false;
  const runStream = async (client: Anthropic, model: string): Promise<Anthropic.Message> => {
    const stream = client.messages.stream({ ...params, model });

    if (onTextDelta) {
      let currentBlockIsText = false;
      for await (const event of stream) {
        if (event.type === "content_block_start") {
          currentBlockIsText = event.content_block.type === "text";
        } else if (event.type === "content_block_delta" && currentBlockIsText) {
          if (event.delta.type === "text_delta") {
            hasStreamedText = true;
            onTextDelta(event.delta.text);
          }
        } else if (event.type === "content_block_stop") {
          currentBlockIsText = false;
        }
      }
    }
    const finalMessage = await stream.finalMessage();
    return finalMessage;
  };

  try {
    return await runStream(primaryAnthropicClient(), params.model);
  } catch (err) {
    if (isProviderModelError(err) && !hasStreamedText && DIRECT_SONNET_FALLBACK_MODEL !== directModelFromGateway(params.model)) {
      const fallbackModel = gatewayAnthropic ? toGatewayModel(DIRECT_SONNET_FALLBACK_MODEL) : DIRECT_SONNET_FALLBACK_MODEL;
      console.warn(
        "[apex] primary Anthropic model unavailable; retrying fallback model",
        { primary: params.model, fallback: fallbackModel, error: summarizeProviderError(err) },
      );
      try {
        return await runStream(primaryAnthropicClient(), fallbackModel);
      } catch (fallbackErr) {
        if (isAnthropicBillingError(fallbackErr)) {
          openBreaker();
          throw new ApexProviderBillingError();
        }
        throw fallbackErr;
      }
    }
    if (shouldFallbackToDirectAnthropic(hasStreamedText)) {
      console.warn("[apex] AI Gateway failed before streaming; retrying direct Anthropic", summarizeProviderError(err));
      try {
        return await runStream(directAnthropic!, DIRECT_SONNET_MODEL);
      } catch (fallbackErr) {
        if (isProviderModelError(fallbackErr) && DIRECT_SONNET_FALLBACK_MODEL !== DIRECT_SONNET_MODEL) {
          console.warn(
            "[apex] direct Anthropic primary model unavailable; retrying direct fallback",
            { primary: DIRECT_SONNET_MODEL, fallback: DIRECT_SONNET_FALLBACK_MODEL, error: summarizeProviderError(fallbackErr) },
          );
          return await runStream(directAnthropic!, DIRECT_SONNET_FALLBACK_MODEL);
        }
        if (isAnthropicBillingError(fallbackErr)) {
          openBreaker();
          throw new ApexProviderBillingError();
        }
        throw fallbackErr;
      }
    }
    if (isAnthropicBillingError(err)) {
      openBreaker();
      throw new ApexProviderBillingError();
    }
    throw err;
  }
}

async function runAgenticLoop(
  initialMessages: Anthropic.MessageParam[],
  initialActions: string[],
  user: ApexUserContext,
  supabase: SupabaseAdminClient,
  systemPromptStatic: string,
  systemPromptDynamic: string | null,
  entityRef: ContextRef | null,
  apexMode: ApexRequestMode,
  onTextDelta?: (text: string) => void,
): Promise<
  | { kind: "final"; response: string; actions: string[]; replaced: boolean }
  | { kind: "pending"; response: string; pending: PendingAction[]; checkpoint: Checkpoint; checkpoint_sig: string; actions: string[] }
> {
  const userTools = getToolsForScope(
    user,
    requestToolScope(entityRef?.type ?? null, apexMode),
  );
  const definitions = getToolDefinitions(userTools);

  // Prompt caching (Anthropic ephemeral, TTL 5min default):
  //
  // - Bloco STÁTICO do system (persona PhD + supplements de modo): cacheável.
  //   Em multi-turn cai em ~90% custo input e ~50% latência (Anthropic docs).
  // - Bloco DINÂMICO (contexto do paciente selecionado): muda toda mensagem,
  //   não vale cachear.
  // - Tool definitions também são estáticas no escopo do user — cacheamos o
  //   último item do array, o que sinaliza ao SDK que ALL tools acima dele
  //   formam um único bloco cacheável (regra cumulativa do cache_control).
  const systemBlocks: Anthropic.TextBlockParam[] = [
    { type: "text", text: systemPromptStatic, cache_control: { type: "ephemeral" } },
  ];
  if (systemPromptDynamic) {
    systemBlocks.push({ type: "text", text: systemPromptDynamic });
  }

  const definitionsCached: Anthropic.Tool[] = definitions.length > 0
    ? [
        ...definitions.slice(0, -1),
        { ...definitions[definitions.length - 1], cache_control: { type: "ephemeral" } },
      ]
    : definitions;

  const messages = [...initialMessages];
  const actionsTaken = [...initialActions];

  for (let i = 0; i < 10; i++) {
    const response = await callAnthropicWithStream({
      model: SONNET_MODEL, max_tokens: 4096, temperature: 0.3,
      system: systemBlocks, tools: definitionsCached, messages,
    }, onTextDelta);

    if (response.stop_reason === "end_turn") {
      const textBlock = response.content.find((b): b is Anthropic.TextBlock => b.type === "text");
      let finalText = textBlock?.text ?? "";
      let replaced = false;

      // Self-critique pass: só ativa em Patient mode (modo clínico crítico
      // onde qualidade é prioridade). CRM/CFO/Autofill não passam — latência
      // adicional não compensa o ganho.
      if (entityRef?.type === "patient" && finalText.length >= 80) {
        const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
        const userPromptHint = typeof lastUserMsg?.content === "string"
          ? lastUserMsg.content
          : Array.isArray(lastUserMsg?.content)
          ? lastUserMsg.content.filter((b) => b.type === "text").map((b) => (b as { text: string }).text).join(" ")
          : "";

        if (needsClinicalCritique(userPromptHint, finalText)) {
          const critique = await selfCritique(finalText, { userPrompt: userPromptHint });
          if (!critique.ok && critique.rewrite) {
            finalText = critique.rewrite;
            replaced = true;
          }
        }
      }

      return { kind: "final", response: finalText, actions: actionsTaken, replaced };
    }
    if (response.stop_reason !== "tool_use") break;

    const toolUseBlocks = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    const writeBlocks = toolUseBlocks.filter((b) => APPROVAL_TOOL_NAMES.has(b.name));
    messages.push({ role: "assistant", content: response.content });

    if (writeBlocks.length > 0) {
      // Reads paralelos via Promise.all — quando a LLM solicita múltiplos reads
      // mais writes no mesmo turno, executar em paralelo reduz latência ~40%
      // sem risco (reads são idempotentes; writes vão pro gate de approval).
      const readBlocks = toolUseBlocks.filter((b) => !APPROVAL_TOOL_NAMES.has(b.name));
      const readResults: Anthropic.ToolResultBlockParam[] = await Promise.all(
        readBlocks.map(async (block) => {
          const tool = findAllowedTool(block.name, userTools);
          if (!tool) {
            return { type: "tool_result" as const, tool_use_id: block.id, content: `Tool não autorizada: ${block.name}` };
          }
          const { result } = await tool.execute(block.input as Record<string, unknown>, user, supabase);
          return { type: "tool_result" as const, tool_use_id: block.id, content: result };
        }),
      );
      if (readResults.length > 0) {
        const pendingPlaceholders: Anthropic.ToolResultBlockParam[] = writeBlocks.map((b) => ({
          type: "tool_result", tool_use_id: b.id, content: "[Aguardando aprovação]",
        }));
        messages.push({ role: "user", content: [...readResults, ...pendingPlaceholders] });
      }

      const textBlock = response.content.find((b): b is Anthropic.TextBlock => b.type === "text");
      const pending: PendingAction[] = writeBlocks.map((b) => {
        const tool = findAllowedTool(b.name, userTools);
        const summary = tool?.summarize?.(b.input as Record<string, unknown>) ?? b.name;
        return {
          id: b.id,
          tool: b.name,
          tool_label: tool?.meta.label ?? b.name,
          input: b.input as Record<string, unknown>,
          summary,
        };
      });

      const checkpoint: Checkpoint = {
        messages,
        actions_taken: actionsTaken,
        entity_ref: entityRef,
        apex_mode: apexMode,
      };
      return {
        kind: "pending",
        response: textBlock?.text ?? "Revise e aprove as ações propostas.",
        pending,
        checkpoint,
        checkpoint_sig: signCheckpoint(checkpoint),
        actions: actionsTaken,
      };
    }

    // Mesmo padrão de paralelização — quando todas as tools do turno são reads
    // (sem writes), Promise.all corta latência. Actions retornadas por tools
    // não-approval ainda são raras (a maioria das auto-tools só lê), mas se
    // existirem precisam ser preservadas — coletamos do retorno paralelo.
    const parallelResults = await Promise.all(
      toolUseBlocks.map(async (block) => {
        const tool = findAllowedTool(block.name, userTools);
        if (!tool) {
          return { result: `Tool não autorizada: ${block.name}`, action: undefined as string | undefined, id: block.id };
        }
        const { result, action } = await tool.execute(block.input as Record<string, unknown>, user, supabase);
        return { result, action, id: block.id };
      }),
    );
    const toolResults: Anthropic.ToolResultBlockParam[] = parallelResults.map((r) => ({
      type: "tool_result", tool_use_id: r.id, content: r.result,
    }));
    for (const r of parallelResults) if (r.action) actionsTaken.push(r.action);
    messages.push({ role: "user", content: toolResults });
  }

  return { kind: "final", response: "Processamento concluído.", actions: actionsTaken, replaced: false };
}

async function handleResume(
  body: { action: "execute_pending"; approved_ids?: string[]; checkpoint?: Checkpoint; checkpoint_sig?: string },
  user: ApexUserContext,
  supabase: SupabaseAdminClient,
) {
  const approved = new Set(body.approved_ids ?? []);
  const checkpoint = body.checkpoint;
  if (!checkpoint || !Array.isArray(checkpoint.messages) || checkpoint.messages.length === 0) {
    return NextResponse.json({ error: "Checkpoint inválido" }, { status: 400 });
  }

  // Verifica HMAC do checkpoint antes de executar qualquer tool. Bloqueia
  // approval-gate bypass via payload forjado.
  if (!body.checkpoint_sig || !verifyCheckpoint(checkpoint, body.checkpoint_sig)) {
    console.warn("[apex] checkpoint signature inválida", { userId: user.userId, role: user.role });
    return NextResponse.json({ error: "Checkpoint adulterado ou expirado" }, { status: 403 });
  }

  return createSSEResponse(async (send) => {
    const messages = [...checkpoint.messages];
    const actionsTaken = [...(checkpoint.actions_taken ?? [])];
    const entityRef = checkpoint.entity_ref ?? null;
    const apexMode = checkpoint.apex_mode ?? null;
    const userTools = getToolsForScope(
      user,
      requestToolScope(entityRef?.type ?? null, apexMode),
    );

    let lastAssistantIdx = -1;
    for (let i = messages.length - 1; i >= 0; i--) if (messages[i].role === "assistant") { lastAssistantIdx = i; break; }
    if (lastAssistantIdx === -1) { send("error", { message: "Checkpoint sem assistant message" }); return; }

    const assistantContent = messages[lastAssistantIdx].content;
    if (!Array.isArray(assistantContent)) { send("error", { message: "Checkpoint inválido" }); return; }

    const toolUseBlocks = assistantContent.filter((b): b is Anthropic.ToolUseBlock =>
      typeof b === "object" && b !== null && "type" in b && b.type === "tool_use"
    );

    const resolved: Anthropic.ToolResultBlockParam[] = [];
    for (const block of toolUseBlocks) {
      const tool = findAllowedTool(block.name, userTools);
      if (!tool) {
        resolved.push({ type: "tool_result", tool_use_id: block.id, content: "Tool não autorizada pra essa role." });
        continue;
      }
      const isApproval = APPROVAL_TOOL_NAMES.has(block.name);
      if (!isApproval) {
        const { result } = await tool.execute(block.input as Record<string, unknown>, user, supabase);
        resolved.push({ type: "tool_result", tool_use_id: block.id, content: result });
        continue;
      }
      if (approved.has(block.id)) {
        const { result, action } = await tool.execute(block.input as Record<string, unknown>, user, supabase);
        const looksLikeError = result.toLowerCase().startsWith("erro");
        await logApexAudit(supabase, {
          user, scope: tool.meta.scope, toolName: block.name,
          toolInput: block.input as Record<string, unknown>,
          resultText: result, success: !looksLikeError, entityRef,
        });
        if (action) actionsTaken.push(action);
        resolved.push({ type: "tool_result", tool_use_id: block.id, content: result });
      } else {
        resolved.push({ type: "tool_result", tool_use_id: block.id, content: "Ação descartada pelo especialista." });
      }
    }

    const cleanedMessages = messages.slice(0, lastAssistantIdx + 1);
    cleanedMessages.push({ role: "user", content: resolved });

    const systemPromptStatic = buildSystemPrompt(
      requestPromptScope(entityRef?.type ?? null, apexMode),
      apexMode === "autofill" || apexMode === "admin" ? apexMode : null,
      user.locale,
    );
    const systemPromptDynamic = await buildContextForRef(entityRef, user, supabase);

    const outcome = await runAgenticLoop(
      cleanedMessages, actionsTaken, user, supabase,
      systemPromptStatic, systemPromptDynamic, entityRef, apexMode,
      (text) => send("delta", { text }),
    );

    if (outcome.kind === "pending") {
      send("pending", {
        response: outcome.response,
        pending_actions: outcome.pending,
        actions_taken: outcome.actions,
        checkpoint: outcome.checkpoint,
        checkpoint_sig: outcome.checkpoint_sig,
      });
    } else {
      // Self-critique pode ter reescrito o texto após o stream — sinaliza
      // pro cliente substituir o que foi acumulado.
      if (outcome.replaced) send("replace", { text: outcome.response });
      send("done", { response: outcome.response, actions_taken: outcome.actions });
    }
  });
}

async function handleNewMessage(
  args: {
    message: string;
    entityRef: ContextRef | null;
    apexMode: ApexRequestMode;
    history: Array<{ role: string; content: string }>;
    file: { buffer: ArrayBuffer; name: string } | null;
  },
  user: ApexUserContext,
  supabase: SupabaseAdminClient,
) {
  type ContentBlock = Anthropic.TextBlockParam | Anthropic.DocumentBlockParam;
  const userContent: ContentBlock[] = [];

  if (args.message) userContent.push({ type: "text", text: args.message });
  if (args.file) {
    const ext = args.file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_APEX_FILE_EXTENSIONS.has(ext)) {
      return NextResponse.json({ error: "Tipo de arquivo não permitido" }, { status: 415 });
    }
    if (args.file.buffer.byteLength > MAX_APEX_FILE_BYTES) {
      return NextResponse.json({ error: "Arquivo excede o limite de 10 MB" }, { status: 413 });
    }
    if (ext === "pdf") {
      const base64 = Buffer.from(args.file.buffer).toString("base64");
      userContent.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: base64 } });
    } else if (ext === "xlsx") {
      const sheets = await readXlsxFile(Buffer.from(args.file.buffer));
      const csvParts = sheets.map(({ sheet, data }) =>
        `=== ${sheet} ===\n${data.map((row) => row.map(csvCell).join(',')).join('\n')}`,
      );
      userContent.push({ type: "text", text: `[Arquivo: ${args.file.name}]\n${csvParts.join("\n\n").slice(0, MAX_EXTRACTED_FILE_CHARS)}` });
    } else {
      const text = new TextDecoder().decode(args.file.buffer).slice(0, MAX_EXTRACTED_FILE_CHARS);
      userContent.push({ type: "text", text: `[Arquivo: ${args.file.name}]\n${text}` });
    }
  }

  if (userContent.length === 0) return NextResponse.json({ error: "Mensagem vazia" }, { status: 400 });

  const triageText = userContent
    .filter((block): block is Anthropic.TextBlockParam => block.type === "text")
    .map((block) => block.text)
    .join("\n");
  const triage = detectClinicalRedFlag(triageText, user.locale);
  if (triage) {
    return createSSEResponse(async (send) => {
      await logApexAudit(supabase, {
        user,
        scope: "clinical",
        toolName: "clinical_red_flag_intercepted",
        toolInput: { category: triage.category, entityRef: args.entityRef },
        resultText: triage.response,
        success: true,
        entityRef: args.entityRef,
      });
      send("done", {
        response: triage.response,
        actions_taken: [`clinical_red_flag:${triage.category}`],
      });
    });
  }

  return createSSEResponse(async (send) => {
    send("ready");
    const promptScope = requestPromptScope(
      args.entityRef?.type ?? null,
      args.apexMode,
    );
    const systemPromptStatic = buildSystemPrompt(
      promptScope,
      args.apexMode === "autofill" || args.apexMode === "admin"
        ? args.apexMode
        : null,
      user.locale,
    );
    const systemPromptDynamic = await buildContextForRef(args.entityRef, user, supabase);

    if (args.entityRef) {
      const firstText = userContent.find((b) => b.type === "text") as Anthropic.TextBlockParam | undefined;
      const contextNote = `[${args.entityRef.type === "patient" ? "Paciente" : args.entityRef.type === "lead" ? "Lead" : "Pagamento"} selecionado: ID ${args.entityRef.id}]\n`;
      if (firstText) firstText.text = contextNote + firstText.text;
      else userContent.unshift({ type: "text", text: contextNote });
    }

    const messages: Anthropic.MessageParam[] = [
      ...args.history.map((h) => ({ role: h.role as "user" | "assistant", content: h.content })),
      { role: "user" as const, content: userContent },
    ];

    const outcome = await runAgenticLoop(
      messages, [], user, supabase,
      systemPromptStatic, systemPromptDynamic, args.entityRef, args.apexMode,
      (text) => send("delta", { text }),
    );

    if (outcome.kind === "pending") {
      send("pending", {
        response: outcome.response,
        pending_actions: outcome.pending,
        actions_taken: outcome.actions,
        checkpoint: outcome.checkpoint,
        checkpoint_sig: outcome.checkpoint_sig,
      });
    } else {
      if (outcome.replaced) send("replace", { text: outcome.response });
      send("done", { response: outcome.response, actions_taken: outcome.actions });
    }
  });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRoleApi(["doctor", "admin"]);
    if (!auth.ok) return NextResponse.json({ error: auth.status === 401 ? "Não autorizado" : "Acesso negado" }, { status: auth.status });

    const supabase = createAdminClient();
    const user = await resolveApexUserContext(
      auth.ctx.userId,
      auth.ctx.profile,
      supabase,
      request.headers.get(ROUTE_LOCALE_HEADER) ?? request.cookies.get(LOCALE_COOKIE)?.value,
    );
    if (!user) return NextResponse.json({ error: "Perfil não encontrado." }, { status: 412 });

    if (user.role === "doctor" && user.doctorId) {
      const { data: doctorRow } = await supabase
        .from("doctors")
        .select("subscription_tier, subscription_expires_at")
        .eq("id", user.doctorId)
        .maybeSingle();

      const tier = effectiveTier(
        (doctorRow?.subscription_tier as Tier | null) ?? null,
        (doctorRow as { subscription_expires_at?: string | null } | null)?.subscription_expires_at ?? null,
      );

      if (tier === "free") {
        const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

        // Increment ATÔMICO via RPC — previne TOCTOU race onde 2 requests
        // simultâneas leem o mesmo count e ambas escrevem +1 (burst de 2x).
        // O RPC retorna o count pós-incremento; comparamos contra o limite.
        // Se ultrapassou, rejeitamos (o counter fica incrementado — preferimos
        // strict que permissivo nesse cenário de race).
        const { data: newCount, error: incErr } = await supabase
          .rpc("apex_chat_usage_increment", { p_doctor_id: user.doctorId, p_date: today });

        if (incErr) {
          console.error("[apex] rate-limit RPC failed", incErr);
          // Falha no RPC não bloqueia o usuário — preferimos service degradation
          // a hard fail. O audit log captura a anomalia.
        } else if (typeof newCount === "number" && newCount > FREE_DAILY_LIMIT) {
          return NextResponse.json({
            error: "daily_limit",
            message: `Você atingiu o limite Free de ${FREE_DAILY_LIMIT} mensagens hoje. Faça upgrade pra Pro pra ter Apex ilimitado.`,
            limit: FREE_DAILY_LIMIT,
            used: newCount - 1, // exibe o estado pré-tentativa pro user
            upgrade_url: "/preferencias/plano",
          }, { status: 429 });
        }
      }
    }

    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const body = await request.json();
      if (body.action === "execute_pending") return handleResume(body, user, supabase);
      const entityRef = parseEntityRef(body);
      const jsonApexMode = parseApexRequestMode(body.apex_mode);
      return handleNewMessage({
        message: body.message ?? "",
        entityRef,
        apexMode: jsonApexMode,
        history: parseHistory(body.history),
        file: null,
      }, user, supabase);
    }

    const formData = await request.formData();
    const message = (formData.get("message") as string) ?? "";
    const patientId = (formData.get("patient_id") as string) || null;
    const entityRefRaw = formData.get("entity_ref") as string | null;
    let entityRef: ContextRef | null = null;
    if (entityRefRaw) {
      try { entityRef = JSON.parse(entityRefRaw) as ContextRef; } catch { entityRef = null; }
    }
    if (!entityRef && patientId) entityRef = { type: "patient", id: patientId };

    const history = parseHistory(formData.get("history") as string | null);
    const file = formData.get("file") as File | null;
    const fileName = (formData.get("file_name") as string) ?? "";
    const formApexMode = parseApexRequestMode(formData.get("apex_mode"));

    if (file && file.size > MAX_APEX_FILE_BYTES) {
      return NextResponse.json({ error: "Arquivo excede o limite de 10 MB" }, { status: 413 });
    }

    return handleNewMessage({
      message, entityRef,
      apexMode: formApexMode,
      history,
      file: file ? { buffer: await file.arrayBuffer(), name: fileName || file.name } : null,
    }, user, supabase);
  } catch (err) {
    if (isProviderBillingError(err)) {
      console.warn("[apex] provider billing unavailable", err instanceof Error ? err.message : err);
      return NextResponse.json({ error: formatApexErrorMessage(err) }, { status: 503 });
    }
    if (isProviderConfigurationError(err)) {
      console.error("[apex] provider configuration missing");
      return NextResponse.json({ error: formatApexErrorMessage(err) }, { status: 503 });
    }

    console.error("[apex]", err);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
