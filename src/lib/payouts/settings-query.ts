import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { payoutSettingsFromAuditToolInput, type RawPayoutSettings } from "@/lib/payouts/settings";

type Client = SupabaseClient<Database>;

export async function getLatestAuditedPayoutSettings(
  supabase: Client,
  profileId: string,
): Promise<RawPayoutSettings | null> {
  const { data, error } = await supabase
    .from("apex_audit")
    .select("tool_input")
    .eq("profile_id", profileId)
    .in("scope", ["financial", "settings"])
    .eq("tool_name", "pix_key_changed")
    .eq("success", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return null;
  return payoutSettingsFromAuditToolInput(data?.tool_input);
}
