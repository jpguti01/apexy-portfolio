import type { ApexUserContext, SupabaseAdminClient } from "./types";
import type { ContextRef } from "./context/types";
import type { ToolScope } from "./tools/types";
import type { Json } from "@/types/database";

export async function logApexAudit(
  supabase: SupabaseAdminClient,
  args: {
    user: ApexUserContext;
    scope: ToolScope;
    toolName: string;
    toolInput: Record<string, unknown>;
    resultText: string;
    success: boolean;
    entityRef: ContextRef | null;
  },
): Promise<void> {
  try {
    await supabase.from("apex_audit").insert({
      profile_id: args.user.profileId,
      role: args.user.role,
      scope: args.scope,
      tool_name: args.toolName,
      tool_input: args.toolInput as unknown as Json,
      result_text: args.resultText.slice(0, 2000),
      success: args.success,
      entity_type: args.entityRef?.type ?? null,
      entity_id: args.entityRef?.id ?? null,
    });
  } catch (err) {
    console.warn("[apex] audit log failed", err);
  }
}
