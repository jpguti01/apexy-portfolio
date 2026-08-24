type SettingsEvent =
  | { type: 'settings_section_viewed'; section_path: string }
  | { type: 'settings_field_saved'; field_key: string; mode: 'auto' | 'explicit' | 'critical' }
  | { type: 'settings_completeness_level_reached'; level: 'bronze' | 'silver' | 'gold' }
  | { type: 'settings_public_preview_toggled'; variant: 'card' | 'full' }
  | { type: 'settings_critical_action_confirmed'; action_key: string }
  | { type: 'settings_waitlist_joined'; feature_key: string };

const ENABLED = process.env.NEXT_PUBLIC_TELEMETRY_ENABLED === '1';

export function track(event: SettingsEvent): void {
  if (!ENABLED) {
    if (process.env.NODE_ENV !== 'production') {

      console.debug('[telemetry]', event);
    }
    return;
  }
  try {
    void fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
      keepalive: true,
    });
  } catch {
    // best-effort
  }
}
