import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from '@/types/database';
import type { AnalyticsEvent } from '@/types/analytics';
import { untyped } from '@/lib/supabase/untyped';

export async function trackEvent<E extends AnalyticsEvent>(
  supabase: SupabaseClient<Database>,
  event: E,
  opts?: {
    patient_id?: string;
    profile_id?: string;
    source?: 'server' | 'client' | 'cron' | 'api' | 'webhook' | 'mobile' | 'connect';
    context?: Record<string, Json>;
  }
): Promise<void> {
  try {
    await untyped(supabase).from('analytics_events').insert({
      event_name: event.name,
      props_json: event.props as unknown as Json,
      context_json: (opts?.context ?? {}) as Json,
      source: opts?.source ?? 'server',
      event_version: 1,
      patient_id: opts?.patient_id ?? null,
      profile_id: opts?.profile_id ?? null,
    });
  } catch (err) {
    console.error('[analytics] failed to track', event.name, err);
  }
}
