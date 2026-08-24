import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { slugify } from '@/lib/catalog/slugify';
import type { TablesUpdate } from '@/types/database';

export const dynamic = 'force-dynamic';

type Params = Promise<{ id: string }>;

// Lista whitelist de campos editáveis em content_items.
// Fields NÃO editáveis (preservam histórico): id, creator_id, kind, slug,
// faixa, created_at, achievements_count, etc.
const UpdateSchema = z.object({
  title: z.string().min(3).max(120).optional(),
  description: z.string().max(5000).nullable().optional(),
  cover_url: z.string().url().nullable().optional(),
  tags: z.array(z.string()).max(20).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
}).strict();

/**
 * PATCH /api/catalog/update/[id]
 *
 * Atualiza conteúdo (receita ou treino) existente. Marketplace M1 Fase 3.
 *
 * Ownership:
 *   - Doctor/Patient: creator_id == próprio profile_id
 *   - Admin: bypassa
 *
 * Slug é PRESERVADO (não regerado mesmo se title mudar) — protege SEO/links.
 * Se quiser slug novo, arquive + crie nova entry.
 *
 * Bumpa updated_at automaticamente (trigger DB ou manual).
 */
export async function PATCH(req: Request, { params }: { params: Params }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('user_id', user.id)
    .single();
  if (!profile) return NextResponse.json({ error: 'no_profile' }, { status: 404 });

  const { id } = await params;

  // Ownership check
  const { data: item } = await supabase
    .from('content_items')
    .select('id, creator_id, kind, slug')
    .eq('id', id)
    .maybeSingle();
  if (!item) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  if (profile.role !== 'admin' && item.creator_id !== profile.id) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  let body: z.infer<typeof UpdateSchema>;
  try {
    body = UpdateSchema.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: 'invalid_body', details: String(e) }, { status: 400 });
  }

  if (Object.keys(body).length === 0) {
    return NextResponse.json({ error: 'empty_update' }, { status: 400 });
  }

  let tagRows: Array<{ id: string; slug: string; kind_scope: string[] }> | null = null;
  let tagSlugs: string[] | null = null;
  if (body.tags !== undefined) {
    tagSlugs = Array.from(new Set(body.tags.map((tag) => slugify(tag)).filter(Boolean))).slice(0, 20);
    if (tagSlugs.length > 0) {
      const { data: tags, error: tagsError } = await supabase
        .from('content_tags')
        .select('id, slug, kind_scope')
        .in('slug', tagSlugs);
      if (tagsError) {
        return NextResponse.json(
          { error: 'tag_lookup_failed', detail: tagsError.message },
          { status: 500 },
        );
      }
      tagRows = (tags ?? []).filter((tag) => tag.kind_scope.includes(item.kind));
      const validSlugs = new Set(tagRows.map((tag) => tag.slug));
      const invalidSlugs = tagSlugs.filter((slug) => !validSlugs.has(slug));
      if (invalidSlugs.length > 0) {
        return NextResponse.json(
          { error: 'invalid_tags', tags: invalidSlugs },
          { status: 400 },
        );
      }
    } else {
      tagRows = [];
    }
  }

  const updateData: TablesUpdate<'content_items'> = { updated_at: new Date().toISOString() };
  if (body.title !== undefined) updateData.title = body.title;
  if (body.description !== undefined) updateData.description = body.description;
  if (body.cover_url !== undefined) updateData.cover_url = body.cover_url;
  if (body.status !== undefined) updateData.status = body.status;

  const { data: updated, error } = await supabase
    .from('content_items')
    .update(updateData)
    .eq('id', id)
    .select('id, slug, kind, status, updated_at')
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { error: 'update_failed', detail: error?.message ?? 'unknown' },
      { status: 500 },
    );
  }

  if (tagRows) {
    const { error: deleteTagsError } = await supabase
      .from('content_item_tags')
      .delete()
      .eq('content_id', id);
    if (deleteTagsError) {
      return NextResponse.json(
        { error: 'tag_replace_failed', detail: deleteTagsError.message },
        { status: 500 },
      );
    }
    if (tagRows.length > 0) {
      const { error: insertTagsError } = await supabase
        .from('content_item_tags')
        .insert(tagRows.map((tag) => ({ content_id: id, tag_id: tag.id })));
      if (insertTagsError) {
        return NextResponse.json(
          { error: 'tag_replace_failed', detail: insertTagsError.message },
          { status: 500 },
        );
      }
    }
  }

  // Invalidate caches similar ao publish
  revalidatePath(`/catalogo/${updated.kind === 'recipe' ? 'receitas' : 'treinos'}`);
  revalidatePath('/criar/meus-conteudos');
  revalidatePath(`/marketplace/conteudo`);

  return NextResponse.json({
    ok: true,
    id: updated.id,
    slug: updated.slug,
    kind: updated.kind,
    status: updated.status,
    updated_at: updated.updated_at,
  });
}
