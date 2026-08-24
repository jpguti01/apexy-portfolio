// src/lib/tokens/share-tracking.ts
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { createHash } from 'node:crypto';
import type { ShareSurface, EarnResult } from './types';
import { trackEvent } from '@/lib/analytics';

export function hashIp(ip: string, salt: string): string {
  return createHash('sha256').update(`${ip}:${salt}`).digest('hex');
}

export async function createShareLinkWithClient(
  sb: SupabaseClient<Database>,
  patientId: string,
  surface: ShareSurface,
  surfaceId: string | null,
  ownerIp: string
): Promise<{ id: string; url: string }> {
  // 1. Insere row sem owner_ip_hash (precisamos do id pra usar como salt)
  const { data: row, error } = await sb
    .from('share_links')
    .insert({ patient_id: patientId, surface, surface_id: surfaceId })
    .select('id')
    .single();
  if (error || !row) throw new Error(`share_link_create_failed: ${error?.message ?? 'no_row'}`);

  // 2. Computa owner_ip_hash com id como salt e atualiza
  const ownerHash = hashIp(ownerIp, row.id);
  await sb.from('share_links').update({ owner_ip_hash: ownerHash }).eq('id', row.id);

  // Telemetria: link criado — best-effort.
  try {
    await trackEvent(
      sb,
      {
        name: 'share_link_created',
        props: { surface, surface_id: surfaceId },
      },
      { patient_id: patientId }
    );
  } catch (err) {
    console.warn('[tokens/createShareLink] telemetry failed', err);
  }

  return { id: row.id, url: `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/s/${row.id}` };
}

type EarnFn = (
  patientId: string,
  action: 'share_conquest_clicked' | 'share_publication_clicked',
  opts: { sourceKind?: string; sourceId?: string; meta?: Record<string, unknown> }
) => Promise<EarnResult>;

export async function registerClickWithClient(
  sb: SupabaseClient<Database>,
  shareLinkId: string,
  clickerIp: string,
  earnFn: EarnFn
): Promise<{ credited: boolean; was_first_unique_click: boolean }> {
  // 1. Lê share_links row
  const { data: link } = await sb
    .from('share_links')
    .select('id, patient_id, surface, surface_id, owner_ip_hash, unique_click_count, credited_at')
    .eq('id', shareLinkId)
    .maybeSingle();
  if (!link) return { credited: false, was_first_unique_click: false };

  // 2. Computa hash com id-como-salt
  const clickerHash = hashIp(clickerIp, shareLinkId);

  // 3. Insert idempotente em share_link_clicks
  const { error: insertErr } = await sb.from('share_link_clicks').insert({
    share_link_id: shareLinkId,
    ip_hash: clickerHash,
  });
  // PK violation = clique repetido — não erra fluxo, só não credita de novo
  const wasNewClick = !insertErr;

  // 4. Owner click — não conta
  if (clickerHash === link.owner_ip_hash) {
    if (wasNewClick) {
      const newCount = await getClickCount(sb, shareLinkId);
      await sb
        .from('share_links')
        .update({ click_count: newCount })
        .eq('id', shareLinkId);
    }
    return { credited: false, was_first_unique_click: false };
  }

  // 5. Click externo válido — incrementa unique_click_count
  let credited = false;
  const wasFirstUnique = wasNewClick && (link.unique_click_count ?? 0) === 0;

  if (wasNewClick) {
    const newUnique = (link.unique_click_count ?? 0) + 1;
    const newCount = await getClickCount(sb, shareLinkId);
    await sb
      .from('share_links')
      .update({
        click_count: newCount,
        unique_click_count: newUnique,
        first_clicked_at: link.unique_click_count === 0 ? new Date().toISOString() : undefined,
      })
      .eq('id', shareLinkId);
  }

  // 6. Credita se ainda não creditou
  if (!link.credited_at && wasFirstUnique) {
    const action =
      link.surface === 'publication'
        ? 'share_publication_clicked'
        : 'share_conquest_clicked';
    const r = await earnFn(link.patient_id, action, {
      sourceKind: 'share_link',
      sourceId: link.surface_id ?? link.id,
      meta: { share_link_id: link.id, surface: link.surface },
    });
    if (r.ok) {
      await sb
        .from('share_links')
        .update({ credited_at: new Date().toISOString() })
        .eq('id', link.id);
      credited = true;
    }
  }

  // Telemetria: clique externo registrado (qualquer click externo, não só
  // o primeiro). Skip cliques do owner — irrelevantes.
  if (clickerHash !== link.owner_ip_hash) {
    try {
      await trackEvent(
        sb,
        {
          name: 'share_link_clicked',
          props: {
            share_link_id: shareLinkId,
            was_first_unique_click: wasFirstUnique,
            surface: link.surface,
          },
        },
        { patient_id: link.patient_id }
      );
    } catch (err) {
      console.warn('[tokens/registerClick] telemetry failed', err);
    }
  }

  return { credited, was_first_unique_click: wasFirstUnique };
}

async function getClickCount(
  sb: SupabaseClient<Database>,
  shareLinkId: string
): Promise<number> {
  const { count } = await sb
    .from('share_link_clicks')
    .select('share_link_id', { count: 'exact', head: true })
    .eq('share_link_id', shareLinkId);
  return count ?? 0;
}
