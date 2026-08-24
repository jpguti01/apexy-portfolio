import type Anthropic from "@anthropic-ai/sdk";
import type { ApexUserContext, SupabaseAdminClient } from "../types";

export type ToolScope = "clinical" | "crm" | "financial" | "autofill" | "content" | "general" | "admin";
export type ToolGate = "auto" | "approval";
export type ToolOwnership = "own" | "global";

export interface ToolMeta {
  scope: ToolScope;
  allowedRoles: ("doctor" | "admin")[];
  ownership: ToolOwnership;
  gate: ToolGate;
  /** Curto, mostrado na UI de pending action e no audit log. */
  label: string;
}

export interface ApexTool<TInput = Record<string, unknown>> {
  meta: ToolMeta;
  definition: Anthropic.Tool;
  execute: (
    input: TInput,
    user: ApexUserContext,
    supabase: SupabaseAdminClient,
  ) => Promise<{ result: string; action?: string }>;
  summarize?: (input: TInput) => string;
}
