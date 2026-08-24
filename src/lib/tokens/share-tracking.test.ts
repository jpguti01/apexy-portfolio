// src/lib/tokens/share-tracking.test.ts
import { describe, it, expect, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { hashIp, registerClickWithClient, createShareLinkWithClient } from './share-tracking';

type Sb = SupabaseClient<Database>;

interface InsertedClick {
  share_link_id: string;
  ip_hash: string;
}

interface UpdatePayload {
  click_count?: number;
  unique_click_count?: number;
  first_clicked_at?: string;
  credited_at?: string;
  owner_ip_hash?: string;
}

describe('hashIp', () => {
  it('produces stable sha256 hex with salt', () => {
    const a = hashIp('1.2.3.4', 'salt-x');
    const b = hashIp('1.2.3.4', 'salt-x');
    const c = hashIp('1.2.3.4', 'salt-y');
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('registerClickWithClient', () => {
  it('inserts click with id-as-salt and credits when first unique', async () => {
    const inserts: InsertedClick[] = [];
    const updates: UpdatePayload[] = [];
    const sb = {
      from: vi.fn((tbl: string) => {
        if (tbl === 'share_links') {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            maybeSingle: vi.fn().mockResolvedValue({
              data: {
                id: 'sl-1',
                patient_id: 'p1',
                surface: 'publication',
                surface_id: 'pub-1',
                owner_ip_hash: 'OWNER-HASH-DIFFERENT',
                click_count: 0,
                unique_click_count: 0,
                credited_at: null,
              },
              error: null,
            }),
            update: vi.fn((u: UpdatePayload) => {
              updates.push(u);
              return { eq: vi.fn().mockResolvedValue({ error: null }) };
            }),
          };
        }
        if (tbl === 'share_link_clicks') {
          const chain: {
            insert: ReturnType<typeof vi.fn>;
            select: ReturnType<typeof vi.fn>;
            eq: ReturnType<typeof vi.fn>;
            then?: (resolve: (value: { count: number; error: null }) => void) => void;
          } = {
            insert: vi.fn((r: InsertedClick) => {
              inserts.push(r);
              return Promise.resolve({ error: null, data: r });
            }),
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
          };
          // count query thenable
          chain.then = (resolve: (value: { count: number; error: null }) => void) =>
            resolve({ count: 1, error: null });
          return chain;
        }
        return {};
      }),
    } as unknown as Sb;
    const earnSpy = vi.fn(async () => ({ ok: true as const, delta: 3, balance_after: 13 }));
    const result = await registerClickWithClient(sb, 'sl-1', '8.8.8.8', earnSpy);
    expect(result.credited).toBe(true);
    expect(earnSpy).toHaveBeenCalledWith('p1', 'share_publication_clicked', expect.any(Object));
    expect(inserts[0].share_link_id).toBe('sl-1');
    expect(inserts[0].ip_hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('does not credit when click is from owner ip', async () => {
    const earnSpy = vi.fn();
    const sb = {
      from: vi.fn((tbl: string) => {
        if (tbl === 'share_links') {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            maybeSingle: vi.fn().mockResolvedValue({
              data: {
                id: 'sl-1',
                patient_id: 'p1',
                surface: 'publication',
                surface_id: 'pub-1',
                owner_ip_hash: hashIp('8.8.8.8', 'sl-1'),
                click_count: 0,
                unique_click_count: 0,
                credited_at: null,
              },
              error: null,
            }),
            update: vi.fn(() => ({ eq: vi.fn().mockResolvedValue({ error: null }) })),
          };
        }
        if (tbl === 'share_link_clicks') {
          const chain: {
            insert: ReturnType<typeof vi.fn>;
            select: ReturnType<typeof vi.fn>;
            eq: ReturnType<typeof vi.fn>;
            then?: (resolve: (value: { count: number; error: null }) => void) => void;
          } = {
            insert: vi.fn().mockResolvedValue({ error: null }),
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
          };
          chain.then = (resolve: (value: { count: number; error: null }) => void) =>
            resolve({ count: 1, error: null });
          return chain;
        }
        return {};
      }),
    } as unknown as Sb;
    const result = await registerClickWithClient(sb, 'sl-1', '8.8.8.8', earnSpy);
    expect(result.credited).toBe(false);
    expect(earnSpy).not.toHaveBeenCalled();
  });
});

describe('createShareLinkWithClient', () => {
  it('inserts row, computes owner_ip_hash with id as salt, and returns url', async () => {
    const updates: UpdatePayload[] = [];
    const sb = {
      from: vi.fn(() => ({
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({ data: { id: 'sl-new' }, error: null }),
          })),
        })),
        update: vi.fn((u: UpdatePayload) => {
          updates.push(u);
          return { eq: vi.fn().mockResolvedValue({ error: null }) };
        }),
      })),
    } as unknown as Sb;
    const r = await createShareLinkWithClient(sb, 'p1', 'publication', 'pub-1', '1.2.3.4');
    expect(r.id).toBe('sl-new');
    expect(r.url).toContain('/s/sl-new');
    expect(updates[0].owner_ip_hash).toBe(hashIp('1.2.3.4', 'sl-new'));
  });
});
