// Persiste memórias extraídas em apex_patient_memory, deduplicando contra
// entries existentes (mesmo kind + content similar) e respeitando RLS via
// service_role client.
//
// Sprint Onda 3+ (conflict resolver): antes de persistir, dispara
// `detectMemoryConflict` se já existem memórias do mesmo kind. Se Haiku
// detectar contradição com confidence ≥ 0.85, auto-archive a antiga +
// audit log em apex_memory_conflicts.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import {
  shouldAutoApprove,
  type ExtractedMemory,
  type MemoryKind,
} from './auto-extractor';
import {
  detectMemoryConflict,
  shouldAutoArchive,
  type ExistingMemorySnapshot,
} from './conflict-resolver';

export interface PersistArgs {
  supabase: SupabaseClient<Database>;
  patientId: string;
  doctorId: string;
  memories: ExtractedMemory[];
  model: string;
}

export interface PersistResult {
  inserted: number;
  skipped_duplicate: number;
  pending: number;
  archived_by_conflict: number;
  errors: string[];
}

function normalizeForDedup(s: string): string {
  return s
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Persiste memórias com:
 * - Dedup leve: skip se já existe (mesmo patient + kind + content normalizado)
 * - Conflict resolver: detecta contradição com memórias existentes do mesmo kind
 *   e auto-archive a antiga + audit log
 * - Auto-approve: confidence >= 0.85 → review_status='approved'
 * - Pending: confidence < 0.85 → review_status='pending'
 */
export async function persistExtractedMemories(args: PersistArgs): Promise<PersistResult> {
  const result: PersistResult = {
    inserted: 0,
    skipped_duplicate: 0,
    pending: 0,
    archived_by_conflict: 0,
    errors: [],
  };

  if (args.memories.length === 0) return result;

  type ExistingRow = {
    id: string;
    kind: MemoryKind;
    content: string;
    created_at: string;
  };
  const sbAny = args.supabase as unknown as {
    from: (t: string) => {
      select: (c: string) => {
        eq: (col: string, val: unknown) => {
          is: (col: string, val: unknown) => {
            limit: (n: number) => Promise<{ data: ExistingRow[] | null }>;
          };
        };
      };
      insert: (d: Record<string, unknown>) => {
        select: (c: string) => {
          single: () => Promise<{ data: { id: string } | null; error: { message: string } | null }>;
        };
      } | Promise<{ error: { message: string } | null }>;
      update: (d: Record<string, unknown>) => {
        eq: (col: string, val: unknown) => Promise<{ error: { message: string } | null }>;
      };
    };
  };

  const { data: existingRows } = await sbAny
    .from('apex_patient_memory')
    .select('id, kind, content, created_at')
    .eq('patient_id', args.patientId)
    .is('archived_at', null)
    .limit(200);

  const allExisting: ExistingMemorySnapshot[] = (existingRows ?? []).map((r) => ({
    id: r.id,
    kind: r.kind,
    content: r.content,
    created_at: r.created_at,
  }));
  const existingKeys = new Set<string>();
  for (const row of allExisting) {
    existingKeys.add(`${row.kind}|${normalizeForDedup(row.content)}`);
  }

  for (const memory of args.memories) {
    const dedupKey = `${memory.kind}|${normalizeForDedup(memory.content)}`;
    if (existingKeys.has(dedupKey)) {
      result.skipped_duplicate++;
      continue;
    }

    const autoApprove = shouldAutoApprove(memory.confidence);
    const reviewStatus = autoApprove ? 'approved' : 'pending';

    // INSERT nova memory + capturar id pra eventual conflict log
    type InsertRet = { data: { id: string } | null; error: { message: string } | null };
    const insertCall = (sbAny.from('apex_patient_memory') as unknown as {
      insert: (d: Record<string, unknown>) => {
        select: (c: string) => { single: () => Promise<InsertRet> };
      };
    }).insert({
      patient_id: args.patientId,
      doctor_id: args.doctorId,
      kind: memory.kind,
      content: memory.content,
      tags: memory.tags,
      importance: memory.importance,
      source_message: memory.source_message,
      created_by: 'apex',
      auto_extracted: true,
      extraction_confidence: memory.confidence,
      extraction_model: args.model,
      review_status: reviewStatus,
    });

    const insertRes = await insertCall.select('id').single();
    if (insertRes.error || !insertRes.data) {
      result.errors.push(insertRes.error?.message ?? 'insert_failed');
      continue;
    }
    const newMemoryId = insertRes.data.id;

    existingKeys.add(dedupKey);
    if (autoApprove) result.inserted++;
    else result.pending++;

    // CONFLICT RESOLVER: só dispara se nova é auto-approved (alta confidence)
    // pra evitar archive baseado em info especulativa
    if (autoApprove) {
      try {
        const resolverResult = await detectMemoryConflict({
          newMemory: memory,
          existing: allExisting,
        });
        if (
          resolverResult.ok
          && resolverResult.resolution.hasConflict
          && resolverResult.resolution.archivedMemoryId
          && shouldAutoArchive(resolverResult.resolution.confidence)
        ) {
          // Auto-archive a antiga
          const now = new Date().toISOString();
          await (sbAny.from('apex_patient_memory') as unknown as {
            update: (d: Record<string, unknown>) => {
              eq: (col: string, val: unknown) => Promise<{ error: { message: string } | null }>;
            };
          }).update({ archived_at: now }).eq('id', resolverResult.resolution.archivedMemoryId);

          // Audit log
          const auditCall = (sbAny.from('apex_memory_conflicts') as unknown as {
            insert: (d: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
          }).insert({
            patient_id: args.patientId,
            doctor_id: args.doctorId,
            archived_memory_id: resolverResult.resolution.archivedMemoryId,
            new_memory_id: newMemoryId,
            resolution_kind: resolverResult.resolution.resolutionKind ?? 'contradiction',
            reason: resolverResult.resolution.reason ?? 'auto-detected conflict',
            resolver_confidence: resolverResult.resolution.confidence,
            resolver_model: resolverResult.model,
          });
          await auditCall;
          result.archived_by_conflict++;
        }
      } catch (err) {
        console.warn('[apex/memory] conflict resolver failed', err);
      }
    }
  }

  return result;
}
