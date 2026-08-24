import 'server-only';
import { customAlphabet } from 'nanoid';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ContentKind } from './attribution';

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

export type ShareChannel =
  | 'instagram'
  | 'whatsapp'
  | 'linkedin'
  | 'x'
  | 'copy_link'
  | 'native'
  | 'download_image';

export interface CreateShareLinkInput {
  doctorId: string;
  contentKind: ContentKind;
  contentId: string;
  channel?: ShareChannel;
  utmCampaign?: string;
}

export interface CreatedShareLink {
  slug: string;
  shortUrl: string;
}

export async function createShareLink(
  supabase: SupabaseClient,
  input: CreateShareLinkInput,
  baseUrl: string,
): Promise<CreatedShareLink> {
  // Tenta até 3 vezes com 6 chars (62^6 = ~57bi combos); 4ª tentativa usa 7 chars.
  for (let attempt = 0; attempt < 4; attempt++) {
    const length = attempt < 3 ? 6 : 7;
    const slug = customAlphabet(ALPHABET, length)();

    const { error } = await supabase.from('marketplace_share_links').insert({
      slug,
      doctor_id: input.doctorId,
      content_kind: input.contentKind,
      content_id: input.contentId,
      channel: input.channel ?? null,
      utm_campaign: input.utmCampaign ?? null,
    });

    if (!error) {
      return { slug, shortUrl: `${baseUrl}/s/${slug}` };
    }
    if (error.code !== '23505') {
      // Não é PK collision — propaga
      throw new Error(`share_link_create_failed: ${error.message}`);
    }
  }
  throw new Error('share_link_create_failed: too_many_collisions');
}

export interface ResolvedShareLink {
  slug: string;
  doctor_id: string;
  content_kind: string;
  content_id: string;
  channel: string | null;
  utm_campaign: string | null;
}

export async function resolveShareLink(
  supabase: SupabaseClient,
  slug: string,
): Promise<ResolvedShareLink | null> {
  const { data } = await supabase
    .from('marketplace_share_links')
    .select('slug, doctor_id, content_kind, content_id, channel, utm_campaign')
    .eq('slug', slug)
    .maybeSingle();
  return (data ?? null) as ResolvedShareLink | null;
}

/**
 * Read-modify-write simples. Race condition aceita pro M1: dois clicks
 * simultâneos podem contar como 1. Caso real precise de atomicidade,
 * trocar por RPC SQL `increment_share_link_click(p_slug TEXT)`.
 */
export async function incrementShareLinkClick(
  supabase: SupabaseClient,
  slug: string,
): Promise<void> {
  const { data } = await supabase
    .from('marketplace_share_links')
    .select('click_count')
    .eq('slug', slug)
    .maybeSingle();
  if (data) {
    await supabase
      .from('marketplace_share_links')
      .update({
        click_count: (data.click_count ?? 0) + 1,
        last_clicked: new Date().toISOString(),
      })
      .eq('slug', slug);
  }
}
