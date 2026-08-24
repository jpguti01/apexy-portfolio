import { z } from 'zod';

/**
 * Zod schemas for social actions in the catálogo.
 *
 * Naming/limits chosen to match the SQL constraints in
 * `supabase/migrations/00X_catalog_phase2_*.sql` so that validation
 * errors surface at the API boundary instead of as Postgres CHECK
 * violations:
 *   - `body` length ≤ 1500 chars (matches `content_comments_body_len_chk`)
 *   - `parent_comment_id` nullable (top-level comment vs reply)
 */
export const CommentCreateSchema = z.object({
  content_id: z.string().uuid(),
  body: z.string().trim().min(1).max(1500),
  parent_comment_id: z.string().uuid().nullable().default(null),
});

export const CommentHideSchema = z.object({
  comment_id: z.string().uuid(),
});

export const FollowToggleSchema = z.object({
  target_profile_id: z.string().uuid(),
});

export type CommentCreateInput = z.infer<typeof CommentCreateSchema>;
export type CommentHideInput = z.infer<typeof CommentHideSchema>;
export type FollowToggleInput = z.infer<typeof FollowToggleSchema>;
