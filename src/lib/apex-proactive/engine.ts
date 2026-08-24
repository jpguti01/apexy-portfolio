// src/lib/apex-proactive/engine.ts
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import type {
  Tier,
  TriggerType,
  Channel,
  Severity,
  Surface,
  CreatedEvent,
  ApexPrefsRow,
} from './types';
import { channelsFor, weeklyWhatsappCap, dailyWhatsappCap } from './tier-policy';
import { renderTemplate, hasTemplate } from './templates';

let NOW_OVERRIDE: Date | null = null;
export function __test_reset_clock() {
  NOW_OVERRIDE = null;
}
export function __test_set_clock(d: Date) {
  NOW_OVERRIDE = d;
}
function now(): Date {
  return NOW_OVERRIDE ?? new Date();
}

const DEFAULT_DEDUP_HOURS: Record<TriggerType, number> = {
  morning_briefing: 20,
  missed_checkin_2d: 72,
  streak_breaking: 20,
  streak_milestone: 24,
  achievement_unlocked: 1,
  weekly_recap: 24 * 6,
  new_plan_generated: 1,
  bad_checkin_reaction: 4,
  subscription_renewal_due: 24, // dedup diário (cron roda diariamente)
  tier_promoted: 1, // dedup curto — cada tier só é cruzado uma vez
};

const DEFAULT_SEVERITY: Record<TriggerType, Severity> = {
  morning_briefing: 'info',
  missed_checkin_2d: 'warning',
  streak_breaking: 'critical',
  streak_milestone: 'celebration',
  achievement_unlocked: 'celebration',
  weekly_recap: 'info',
  new_plan_generated: 'info',
  bad_checkin_reaction: 'warning',
  subscription_renewal_due: 'warning',
  tier_promoted: 'celebration',
};

const DEFAULT_SURFACE: Record<TriggerType, Surface> = {
  morning_briefing: 'card',
  missed_checkin_2d: 'banner',
  streak_breaking: 'banner',
  streak_milestone: 'card',
  achievement_unlocked: 'card',
  weekly_recap: 'drawer_only',
  new_plan_generated: 'card',
  bad_checkin_reaction: 'toast',
  subscription_renewal_due: 'banner',
  tier_promoted: 'card',
};

export interface CreateApexEventArgs {
  patientId: string;
  profileName: string;
  tier: Tier;
  triggerType: TriggerType;
  payload: Record<string, unknown>;
  dedupWindowHours?: number;
  preferences?: Pick<
    ApexPrefsRow,
    'inapp_enabled' | 'email_enabled' | 'whatsapp_enabled' | 'timezone' | 'quiet_hours_start' | 'quiet_hours_end'
  >;
  claudeRendered?: { title: string; body: string; cta_label?: string; cta_href?: string };
}

// Retorna a hora local (0–23) em uma timezone IANA, sem depender de libs externas.
function localHourIn(timeZone: string, d: Date): number {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    hour: '2-digit',
  });
  const hh = fmt.format(d);
  // Intl pode retornar "24" em algumas plataformas para meia-noite; normaliza.
  const n = parseInt(hh, 10);
  return Number.isFinite(n) ? n % 24 : 0;
}

function parseHourFromHHMM(hhmm: string | null | undefined, fallback: number): number {
  if (!hhmm) return fallback;
  const [h] = hhmm.split(':');
  const n = parseInt(h ?? '', 10);
  return Number.isFinite(n) ? n : fallback;
}

type QuietPrefs = Pick<ApexPrefsRow, 'timezone' | 'quiet_hours_start' | 'quiet_hours_end'>;

export function isQuietNow(prefs: QuietPrefs | undefined, nowDate: Date): boolean {
  const tz = prefs?.timezone ?? 'America/Sao_Paulo';
  const startH = parseHourFromHHMM(prefs?.quiet_hours_start, 22);
  const endH = parseHourFromHHMM(prefs?.quiet_hours_end, 7);
  const h = localHourIn(tz, nowDate);
  if (startH === endH) return false;
  if (startH < endH) {
    // Janela mesma data, ex 01:00 → 06:00
    return h >= startH && h < endH;
  }
  // Janela vira o dia, ex 22:00 → 07:00
  return h >= startH || h < endH;
}

export function nextQuietEnd(prefs: QuietPrefs | undefined, nowDate: Date): Date {
  const tz = prefs?.timezone ?? 'America/Sao_Paulo';
  const endH = parseHourFromHHMM(prefs?.quiet_hours_end, 7);
  const currentLocalH = localHourIn(tz, nowDate);

  // Determina qual o offset (em horas) a partir de "agora" até a próxima ocorrência local de endH.
  // Se ainda nao chegou em endH no dia local atual, faltam (endH - currentLocalH) horas.
  // Caso contrario, faltam (24 - currentLocalH + endH) horas.
  // Como precisamos de um Date concreto e nao temos lib de timezone, somamos as horas em UTC:
  // isso pode errar em <=1h em dias com DST, mas nas tzs alvo (America/Sao_Paulo desde 2019)
  // nao ha DST. Aceitavel para v1 do dispatcher.
  const hoursUntilEnd =
    currentLocalH < endH ? endH - currentLocalH : 24 - currentLocalH + endH;
  // Reseta minutos/segundos para o ponto cheio de endH no fuso local aproximado.
  const anchor = new Date(nowDate.getTime());
  anchor.setUTCMinutes(0, 0, 0);
  return new Date(anchor.getTime() + hoursUntilEnd * 3600_000);
}

function filterChannelsByCapsAndPrefs(
  channels: Channel[],
  tier: Tier,
  counts: { whatsappLast7d: number; whatsappLast24h: number },
  prefs?: CreateApexEventArgs['preferences'],
): Channel[] {
  return channels.filter((ch) => {
    if (ch === 'inapp' && prefs && prefs.inapp_enabled === false) return false;
    if (ch === 'email' && prefs && prefs.email_enabled === false) return false;
    if (ch === 'whatsapp') {
      if (prefs && prefs.whatsapp_enabled === false) return false;
      const weekly = weeklyWhatsappCap(tier);
      if (weekly !== null && counts.whatsappLast7d >= weekly) return false;
      const daily = dailyWhatsappCap(tier);
      if (daily !== null && counts.whatsappLast24h >= daily) return false;
    }
    return true;
  });
}

async function dedupCheck(
  supabase: SupabaseClient<Database>,
  patientId: string,
  triggerType: TriggerType,
  windowHours: number,
): Promise<boolean> {
  const since = new Date(now().getTime() - windowHours * 3600_000).toISOString();
  const { data, error } = await supabase
    .from('apex_proactive_events')
    .select('id')
    .eq('patient_id', patientId)
    .eq('trigger_type', triggerType)
    .gte('created_at', since)
    .limit(1);
  if (error) return false;
  return !!(data && data.length > 0);
}

async function getCountsLast(
  supabase: SupabaseClient<Database>,
  patientId: string,
): Promise<{ whatsappLast7d: number; whatsappLast24h: number; autonomousLast24h: number }> {
  const now_ = now();
  const d7 = new Date(now_.getTime() - 7 * 24 * 3600_000).toISOString();
  const d1 = new Date(now_.getTime() - 24 * 3600_000).toISOString();

  const week = await supabase
    .from('apex_proactive_events')
    .select('id', { count: 'exact', head: true })
    .eq('patient_id', patientId)
    .contains('channels', ['whatsapp'])
    .gte('created_at', d7);

  const day = await supabase
    .from('apex_proactive_events')
    .select('id', { count: 'exact', head: true })
    .eq('patient_id', patientId)
    .contains('channels', ['whatsapp'])
    .gte('created_at', d1);

  const auto = await supabase
    .from('apex_proactive_actions')
    .select('id', { count: 'exact', head: true })
    .eq('patient_id', patientId)
    .gte('applied_at', d1);

  return {
    whatsappLast7d: week.count ?? 0,
    whatsappLast24h: day.count ?? 0,
    autonomousLast24h: auto.count ?? 0,
  };
}

export async function createApexEvent(
  supabase: SupabaseClient<Database>,
  args: CreateApexEventArgs,
): Promise<CreatedEvent> {
  const window = args.dedupWindowHours ?? DEFAULT_DEDUP_HOURS[args.triggerType];
  const dup = await dedupCheck(supabase, args.patientId, args.triggerType, window);
  if (dup) return { id: '', status: 'skipped', reason: 'dedup' };

  const matrixChannels = channelsFor(args.tier, args.triggerType);
  const counts = await getCountsLast(supabase, args.patientId);
  const finalChannels = filterChannelsByCapsAndPrefs(
    matrixChannels,
    args.tier,
    counts,
    args.preferences,
  );

  if (finalChannels.length === 0) {
    return { id: '', status: 'skipped', reason: 'opt_out' };
  }

  let title: string;
  let body: string;
  let cta_label: string | null = null;
  let cta_href: string | null = null;

  if (args.claudeRendered) {
    title = args.claudeRendered.title;
    body = args.claudeRendered.body;
    cta_label = args.claudeRendered.cta_label ?? null;
    cta_href = args.claudeRendered.cta_href ?? null;
  } else if (hasTemplate(args.triggerType)) {
    const rendered = renderTemplate(args.triggerType, {
      profileName: args.profileName,
      ...(args.payload as Record<string, string | number>),
    });
    title = rendered.title;
    body = rendered.body;
    cta_label = rendered.cta_label ?? null;
    cta_href = rendered.cta_href ?? null;
  } else {
    return { id: '', status: 'skipped', reason: 'no_message_source' };
  }

  // Decisao de status/scheduled_at:
  // - Eventos com SOMENTE 'inapp' sao "delivered" no instante do insert. O render
  //   in-app le do banco sem depender do dispatcher (Task 30), entao gravar como
  //   delivered mantem o caminho de leitura simples ate Tasks 13–19. Spec §8 diz
  //   que in-app ignora quiet hours, entao mesmo durante a janela silenciosa
  //   esses eventos sao entregues imediatamente.
  // - Eventos com canais externos (whatsapp/email) ficam 'pending' para o
  //   dispatcher futuro flippar para 'delivered' apos sucesso de envio. Se
  //   estamos em quiet hours, agendamos pra proxima saida da janela. Spec aceita
  //   diferir o evento inteiro (mesmo com inapp dentro) para v1 — o usuario ve
  //   o card no app quando o dispatcher entregar.
  const nowDate = now();
  const onlyInapp = finalChannels.length === 1 && finalChannels[0] === 'inapp';
  const hasExternal = finalChannels.some((c) => c === 'whatsapp' || c === 'email');

  let insertStatus: 'delivered' | 'pending';
  let insertDeliveredAt: string | null;
  let insertScheduledAt: string;

  if (onlyInapp) {
    insertStatus = 'delivered';
    insertDeliveredAt = nowDate.toISOString();
    insertScheduledAt = nowDate.toISOString();
  } else if (hasExternal && isQuietNow(args.preferences, nowDate)) {
    insertStatus = 'pending';
    insertDeliveredAt = null;
    insertScheduledAt = nextQuietEnd(args.preferences, nowDate).toISOString();
  } else {
    insertStatus = 'pending';
    insertDeliveredAt = null;
    insertScheduledAt = nowDate.toISOString();
  }

  const insertRow = {
    patient_id: args.patientId,
    trigger_type: args.triggerType,
    severity: DEFAULT_SEVERITY[args.triggerType],
    surface: DEFAULT_SURFACE[args.triggerType],
    channels: finalChannels,
    title,
    body,
    cta_label,
    cta_href,
    payload_json: args.payload as never,
    status: insertStatus,
    delivered_at: insertDeliveredAt,
    scheduled_at: insertScheduledAt,
  };

  const { data, error } = await supabase
    .from('apex_proactive_events')
    .insert(insertRow)
    .select('id')
    .single();

  if (error || !data) {
    return { id: '', status: 'skipped', reason: error?.message ?? 'insert_failed' };
  }

  // Fire-and-forget de canais externos (whatsapp / email).
  // Se status='delivered' (apenas inapp), nao ha externo. Se status='pending' com
  // scheduled_at no futuro (deferido por quiet hours), pulamos: o cron do
  // dispatcher (fora de escopo do v1) varrera esses eventos depois. Eventos
  // pending com scheduled_at <= agora vao direto pro dispatcher.
  const isDeferred =
    insertStatus === 'pending' && new Date(insertScheduledAt).getTime() > nowDate.getTime();
  if (hasExternal && !isDeferred) {
    void dispatchExternal(supabase, args, finalChannels, title, body, cta_href).catch((err) => {
      console.error('[apex-proativo] dispatcher externo falhou', err);
    });
  }

  return { id: data.id, status: insertStatus };
}

async function dispatchExternal(
  supabase: SupabaseClient<Database>,
  args: CreateApexEventArgs,
  channels: Channel[],
  title: string,
  body: string,
  ctaHref: string | null,
): Promise<void> {
  if (channels.includes('whatsapp')) {
    const { data: p } = await supabase
      .from('patients')
      .select('profiles!inner(phone)')
      .eq('id', args.patientId)
      .single();
    const phone = (p?.profiles as { phone?: string } | null)?.phone;
    if (phone) {
      const { dispatchWhatsapp } = await import('./dispatcher');
      await dispatchWhatsapp({ patientId: args.patientId, phone, title, body });
    }
  }
  if (channels.includes('email')) {
    // Resolve email via auth admin (requer service role). Em contexto de
    // sessao de usuario isso retorna null e silenciosamente nao envia — ok,
    // pois o canal externo e majoritariamente cron-driven.
    const { data: p } = await supabase
      .from('patients')
      .select('profiles!inner(user_id)')
      .eq('id', args.patientId)
      .single();
    const userId = (p?.profiles as { user_id?: string } | null)?.user_id;
    if (userId) {
      const { data: authUser } = await supabase.auth.admin.getUserById(userId);
      const email = authUser?.user?.email;
      if (email) {
        const { sendWeeklyRecap } = await import('@/lib/email/client');
        await sendWeeklyRecap(email, {
          profileName: args.profileName,
          title,
          body,
          cta_href: ctaHref ?? '/progresso',
        });
      }
    }
  }
}
