import type Anthropic from '@anthropic-ai/sdk';
import { CLINICO_WIDGET_TOOLS } from './tools';
import type { ToolContext, ToolResult } from './tools/types';
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard';

const MAX_TOOL_ITERATIONS = 5;
const MODEL = 'claude-sonnet-4-6';
const MAX_TOKENS = 2048;

export type DispatchFn = (
  name: string,
  input: unknown,
  ctx: ToolContext,
) => Promise<ToolResult<unknown>>;

export type RunAgentArgs = {
  anthropic: Pick<Anthropic, 'messages'>;
  systemPrompt: string;
  messages: Anthropic.MessageParam[];
  ctx: ToolContext;
  dispatch: DispatchFn;
};

export type RunAgentResult =
  | { ok: true; text: string; messages: Anthropic.MessageParam[] }
  | { ok: false; error: string };

export async function runAgent(args: RunAgentArgs): Promise<RunAgentResult> {
  const messages: Anthropic.MessageParam[] = [...args.messages];

  for (let i = 0; i < MAX_TOOL_ITERATIONS; i++) {
    if (isBreakerOpen()) {
      return { ok: false, error: 'anthropic_breaker_open' };
    }
    let response;
    try {
      response = await args.anthropic.messages.create({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        temperature: 0.3,
        system: args.systemPrompt,
        tools: CLINICO_WIDGET_TOOLS,
        messages: [...messages],
      });
    } catch (err) {
      if (isAnthropicBillingError(err)) {
        openBreaker();
        return { ok: false, error: 'anthropic_billing' };
      }
      throw err;
    }

    if (response.stop_reason === 'end_turn') {
      const textBlock = (response.content as Array<{ type: string; text?: string }>).find(
        (b) => b.type === 'text',
      );
      messages.push({ role: 'assistant', content: response.content });
      return { ok: true, text: textBlock?.text ?? '', messages };
    }

    if (response.stop_reason !== 'tool_use') {
      messages.push({ role: 'assistant', content: response.content });
      return { ok: true, text: '', messages };
    }

    const toolUseBlocks = (
      response.content as Array<{ type: string; id?: string; name?: string; input?: unknown }>
    ).filter((b) => b.type === 'tool_use') as Array<{ id: string; name: string; input: unknown }>;

    messages.push({ role: 'assistant', content: response.content });

    const toolResults: Anthropic.ToolResultBlockParam[] = [];
    for (const block of toolUseBlocks) {
      const result = await args.dispatch(block.name, block.input, args.ctx);
      toolResults.push({
        type: 'tool_result',
        tool_use_id: block.id,
        content: result.ok ? JSON.stringify(result.data) : `erro: ${result.error}`,
        is_error: !result.ok,
      });
    }

    messages.push({ role: 'user', content: toolResults });
  }

  // exceeded — força end_turn fake
  return {
    ok: true,
    text: 'Não consegui responder sem chamar mais ferramentas. Tenta reformular a pergunta de forma mais específica.',
    messages,
  };
}
