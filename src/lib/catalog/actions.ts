'use server';

import { revalidatePath } from 'next/cache';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from '@/types/database';
import { createClient } from '@/lib/supabase/server';
import {
  PublishRecipeSchema,
  PublishWorkoutSchema,
  InteractActionSchema,
  AddToPlanSchema,
  type PublishRecipeData,
  type PublishWorkoutData,
} from './schema';
import { slugify, uniqueSlug } from './slugify';
import { checkAddToPlanQuota } from './quota';
import {
  earnTokensWithClient,
  checkRecipePublicationQuality,
  checkWorkoutPublicationQuality,
  evaluatePublicationSavesMilestoneWithClient,
  getCleanSaveCount,
} from '@/lib/tokens';
import { awardPointsSafe } from '@/lib/rewards';
import { maybeGrantFounderPioneerBadge } from './pioneer';

type DB = SupabaseClient<Database>;

/**
 * Pontua Apex Rewards do doctor pela publicação no catálogo.
 * Doctor está identificado por `creatorProfileId` — converte profile → doctor.
 * Idempotência via `referenceId = content_id`.
 *
 * Helper module-scoped (não exportado) — em arquivos 'use server' só exports
 * async são permitidos, mas funções internas podem ser livres.
 */
async function awardCatalogContentPointsSafe(
  sb: DB,
  creatorProfileId: string,
  contentId: string,
): Promise<void> {
  try {
    const { data: doctor } = await sb
      .from('doctors')
      .select('id')
      .eq('profile_id', creatorProfileId)
      .maybeSingle();
    if (!doctor?.id) return;
    await awardPointsSafe({
      doctorId: doctor.id,
      action: 'content_post',
      referenceId: contentId,
    });
  } catch (err) {
    console.warn('[catalog/awardCatalogContentPointsSafe]', err);
  }
}

async function grantPioneerBadgeSafe(
  sb: DB,
  creatorProfileId: string,
): Promise<PublishContentResult['pioneerBadge'] | undefined> {
  try {
    const grant = await maybeGrantFounderPioneerBadge(sb, creatorProfileId);
    return grant.granted
      ? { granted: true, remaining: grant.remainingAfter }
      : undefined;
  } catch (err) {
    console.warn('[catalog/grantPioneerBadgeSafe]', err);
    return undefined;
  }
}

async function getUserProfileId(sb: DB): Promise<string> {
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) throw new Error('unauthorized');
  const { data } = await sb.from('profiles').select('id').eq('user_id', user.id).single();
  if (!data) throw new Error('no_profile');
  return data.id;
}

async function getPatientId(sb: DB, profileId: string): Promise<string> {
  const { data } = await sb
    .from('patients')
    .select('id')
    .eq('profile_id', profileId)
    .maybeSingle();
  if (!data) throw new Error('no_patient');
  return data.id;
}

async function ensureCreatorProfile(sb: DB, profileId: string): Promise<void> {
  const { data } = await sb
    .from('creator_profiles')
    .select('profile_id')
    .eq('profile_id', profileId)
    .maybeSingle();
  if (!data) {
    throw new Error('no_creator_profile: crie um handle em /criar antes de publicar');
  }
}

async function resolveUniqueSlug(sb: DB, title: string): Promise<string> {
  const base = slugify(title);
  return uniqueSlug(base, async (candidate) => {
    const { data } = await sb
      .from('content_items')
      .select('id')
      .eq('slug', candidate)
      .maybeSingle();
    return !!data;
  });
}

async function attachTagsFromSlugs(sb: DB, content_id: string, slugs: string[]): Promise<void> {
  const uniq = Array.from(new Set(slugs.filter(Boolean)));
  if (!uniq.length) return;
  const { data: tags } = await sb.from('content_tags').select('id, slug').in('slug', uniq);
  if (!tags?.length) return;
  await sb
    .from('content_item_tags')
    .upsert(
      tags.map((t) => ({ content_id, tag_id: t.id })),
      { onConflict: 'content_id,tag_id', ignoreDuplicates: true }
    );
}

// Mapeia meal_type (enum) para slug de tag correspondente no catálogo.
function mealTypeToTagSlug(mt: string | null | undefined): string | null {
  if (!mt) return null;
  return mt === 'pre_treino' ? 'pre-treino' : mt === 'pos_treino' ? 'pos-treino' : mt;
}

// Resolve o autor de uma publicação e, quando o número de saves limpos cruza
// um múltiplo de 10, credita 10 tokens (publication_saves_10x) e dispara a
// avaliação de milestone pub_100_saves. Idempotente via threshold_count em
// meta_json — repostagem do mesmo evento é no-op.
async function maybeAwardPublicationSaves(sb: DB, content_id: string): Promise<void> {
  const cleanCount = await getCleanSaveCount(sb, content_id);
  if (cleanCount <= 0 || cleanCount % 10 !== 0) return;

  const { data: pub } = await sb
    .from('content_items')
    .select('creator_id')
    .eq('id', content_id)
    .maybeSingle();
  if (!pub?.creator_id) return;

  const { data: authorPatient } = await sb
    .from('patients')
    .select('id')
    .eq('profile_id', pub.creator_id)
    .maybeSingle();
  if (!authorPatient?.id) return;

  // Idempotência: evita creditar duas vezes o mesmo threshold.
  const { data: prior } = await sb
    .from('token_transactions')
    .select('id')
    .eq('patient_id', authorPatient.id)
    .eq('reason', 'publication_saves_10x')
    .eq('source_id', content_id)
    .filter('meta_json->>threshold_count', 'eq', cleanCount.toString())
    .maybeSingle();
  if (prior) return;

  await earnTokensWithClient(sb, authorPatient.id, 'publication_saves_10x', {
    sourceKind: 'publication',
    sourceId: content_id,
    meta: { threshold_count: cleanCount },
  });

  await evaluatePublicationSavesMilestoneWithClient(
    sb,
    content_id,
    cleanCount,
    authorPatient.id
  );
}

export interface PublishContentResult {
  content_id: string;
  slug: string;
  /** Token earn payload pro toast quando a publicação passa no quality gate. */
  tokenEarn?: { delta: number; reason_label: string };
  /** Badge permanente concedida aos primeiros criadores da campanha Fundadores Apexy. */
  pioneerBadge?: { granted: boolean; remaining: number };
}

/**
 * Opções estendidas para publicação. Quando `creatorRole === 'doctor'`, força
 * `faixa='expert'`, exige `description >= 50 chars` e `cover_url` truthy, e
 * pula todo o fluxo de token earn (loop de tokens é só pra paciente).
 */
export interface PublishOpts {
  creatorRole: 'doctor' | 'patient' | 'admin' | null;
  creatorProfileId: string;
}

export async function publishRecipeWithClient(
  sb: DB,
  userProfileId: string,
  raw: unknown,
  opts?: PublishOpts
): Promise<PublishContentResult> {
  const data: PublishRecipeData = PublishRecipeSchema.parse(raw);

  const isProfessional = opts?.creatorRole === 'doctor';
  if (isProfessional) {
    if (!data.description || data.description.trim().length < 50) {
      throw new Error('description_min_50_chars_required_for_professional');
    }
    if (!data.cover_url) {
      throw new Error('cover_url_required_for_professional');
    }
  }
  const faixa: 'community' | 'expert' = isProfessional ? 'expert' : 'community';

  await ensureCreatorProfile(sb, userProfileId);
  const slug = await resolveUniqueSlug(sb, data.title);

  const { data: item, error } = await sb
    .from('content_items')
    .insert({
      creator_id: userProfileId,
      kind: 'recipe',
      title: data.title,
      slug,
      description: data.description ?? null,
      cover_url: data.cover_url ?? null,
      faixa,
      status: 'published',
      published_at: new Date().toISOString(),
    })
    .select('id')
    .single();
  if (error || !item) throw new Error(`publish_failed: ${error?.message ?? 'no_row'}`);
  const content_id = item.id;

  await sb.from('content_recipe_details').insert({
    content_id,
    meal_type: data.meal_type ?? null,
    prep_min: data.prep_min ?? null,
    servings: data.servings,
    kcal: data.macros?.kcal ?? null,
    protein_g: data.macros?.protein_g ?? null,
    carb_g: data.macros?.carb_g ?? null,
    fat_g: data.macros?.fat_g ?? null,
    diet_flags: data.diet_flags,
  });

  if (data.ingredients.length) {
    await sb.from('content_recipe_ingredients').insert(
      data.ingredients.map((ing, i) => ({
        content_id,
        position: i,
        food_name: ing.food_name,
        amount: ing.amount,
        taco_code: ing.taco_code ?? null,
      }))
    );
  }
  if (data.steps.length) {
    await sb
      .from('content_recipe_steps')
      .insert(data.steps.map((s, i) => ({ content_id, position: i, text: s.text })));
  }
  const derived = mealTypeToTagSlug(data.meal_type);
  const allSlugs = [...data.tag_slugs, ...(derived ? [derived] : [])];
  await attachTagsFromSlugs(sb, content_id, allSlugs);

  const recipeQuality = checkRecipePublicationQuality({
    title: data.title,
    cover_url: data.cover_url ?? null,
    ingredients: data.ingredients,
    steps: data.steps,
  });
  const pioneerBadge = recipeQuality.ok
    ? await grantPioneerBadgeSafe(sb, userProfileId)
    : undefined;

  // Doctor: pula tokens (engajamento é só do paciente) mas pontua Apex Rewards
  // do doctor pelo conteúdo publicado.
  if (isProfessional) {
    awardCatalogContentPointsSafe(sb, userProfileId, content_id).catch(() => { /* swallowed */ });
    return { content_id, slug, pioneerBadge };
  }

  // Earn token de publicação — só credita se a receita passa no quality gate.
  // Best-effort: nenhuma falha aqui afeta o sucesso da publicação.
  let tokenEarn: { delta: number; reason_label: string } | undefined;
  try {
    if (recipeQuality.ok) {
      const { data: patient } = await sb
        .from('patients')
        .select('id')
        .eq('profile_id', userProfileId)
        .maybeSingle();
      if (patient?.id) {
        const earnRes = await earnTokensWithClient(sb, patient.id, 'publish_recipe', {
          sourceKind: 'publication',
          sourceId: content_id,
          meta: { kind: 'recipe' },
        });
        if (earnRes.ok) {
          tokenEarn = { delta: earnRes.delta, reason_label: 'Receita publicada' };
        }
      }
    }
  } catch (err) {
    console.warn('[catalog/publishRecipe] earn token failed', err);
  }

  return { content_id, slug, tokenEarn, pioneerBadge };
}

export async function publishRecipe(raw: unknown, opts?: PublishOpts) {
  const sb = await createClient();
  const profileId = opts?.creatorProfileId ?? (await getUserProfileId(sb));
  const result = await publishRecipeWithClient(sb, profileId, raw, opts);
  revalidatePath('/catalogo/receitas');
  revalidatePath('/catalogo');
  revalidatePath('/criar/meus-conteudos');
  if (result.pioneerBadge?.granted) {
    revalidatePath('/hoje');
    revalidatePath('/voce');
  }
  return result;
}

export async function publishWorkoutWithClient(
  sb: DB,
  userProfileId: string,
  raw: unknown,
  opts?: PublishOpts
): Promise<PublishContentResult> {
  const data: PublishWorkoutData = PublishWorkoutSchema.parse(raw);

  const isProfessional = opts?.creatorRole === 'doctor';
  if (isProfessional) {
    if (!data.description || data.description.trim().length < 50) {
      throw new Error('description_min_50_chars_required_for_professional');
    }
    if (!data.cover_url) {
      throw new Error('cover_url_required_for_professional');
    }
  }
  const faixa: 'community' | 'expert' = isProfessional ? 'expert' : 'community';

  await ensureCreatorProfile(sb, userProfileId);
  const slug = await resolveUniqueSlug(sb, data.title);

  const { data: item, error } = await sb
    .from('content_items')
    .insert({
      creator_id: userProfileId,
      kind: 'workout',
      title: data.title,
      slug,
      description: data.description ?? null,
      cover_url: data.cover_url ?? null,
      duration_s: data.duration_min * 60,
      faixa,
      status: 'published',
      published_at: new Date().toISOString(),
    })
    .select('id')
    .single();
  if (error || !item) throw new Error(`publish_failed: ${error?.message ?? 'no_row'}`);
  const content_id = item.id;

  await sb.from('content_workout_details').insert({
    content_id,
    muscle_groups: data.muscle_groups,
    difficulty: data.difficulty ?? null,
    equipment: data.equipment ?? null,
    duration_min: data.duration_min,
  });

  if (data.exercises.length) {
    await sb.from('content_workout_exercises').insert(
      data.exercises.map((e, i) => ({
        content_id,
        position: i,
        name: e.name,
        sets: e.sets ?? null,
        reps: e.reps ?? null,
        rest_s: e.rest_s ?? null,
        notes: e.notes ?? null,
      }))
    );
  }
  const allSlugs = [...data.tag_slugs, ...data.muscle_groups];
  await attachTagsFromSlugs(sb, content_id, allSlugs);

  // Doctor: pula tokens (engajamento é só do paciente) mas pontua Apex Rewards
  // do doctor pelo conteúdo publicado.
  if (isProfessional) {
    awardCatalogContentPointsSafe(sb, userProfileId, content_id).catch(() => { /* swallowed */ });
    return { content_id, slug };
  }

  // Earn token de publicação — só credita se o treino passa no quality gate.
  // Best-effort: nenhuma falha aqui afeta o sucesso da publicação.
  let tokenEarn: { delta: number; reason_label: string } | undefined;
  try {
    const quality = checkWorkoutPublicationQuality({
      title: data.title,
      cover_url: data.cover_url ?? null,
      exercises: data.exercises.map((e) => ({
        name: e.name,
        sets: e.sets ?? null,
        // reps no schema do catálogo é string (ex.: "10-12"); o quality gate
        // só checa truthiness — passamos a string adiante.
        reps: e.reps ?? null,
      })),
    });
    if (quality.ok) {
      const { data: patient } = await sb
        .from('patients')
        .select('id')
        .eq('profile_id', userProfileId)
        .maybeSingle();
      if (patient?.id) {
        const earnRes = await earnTokensWithClient(sb, patient.id, 'publish_workout', {
          sourceKind: 'publication',
          sourceId: content_id,
          meta: { kind: 'workout' },
        });
        if (earnRes.ok) {
          tokenEarn = { delta: earnRes.delta, reason_label: 'Treino publicado' };
        }
      }
    }
  } catch (err) {
    console.warn('[catalog/publishWorkout] earn token failed', err);
  }

  return { content_id, slug, tokenEarn };
}

export async function publishWorkout(raw: unknown, opts?: PublishOpts) {
  const sb = await createClient();
  const profileId = opts?.creatorProfileId ?? (await getUserProfileId(sb));
  const result = await publishWorkoutWithClient(sb, profileId, raw, opts);
  revalidatePath('/catalogo/treinos');
  revalidatePath('/criar/meus-conteudos');
  return result;
}

export async function toggleInteractionWithClient(
  sb: DB,
  userProfileId: string,
  raw: unknown
): Promise<{ ok: true; state: 'on' | 'off' | 'logged' }> {
  const { content_id, action } = InteractActionSchema.parse(raw);

  if (action === 'like' || action === 'save') {
    const kind = action;
    const { data: existing } = await sb
      .from('content_interactions')
      .select('id')
      .eq('user_id', userProfileId)
      .eq('content_id', content_id)
      .eq('kind', kind)
      .maybeSingle();
    if (existing) return { ok: true, state: 'on' };
    await sb.from('content_interactions').insert({
      user_id: userProfileId,
      content_id,
      kind,
    });

    // Saves milestone — credita o autor da publicação a cada múltiplo de 10
    // saves limpos (anti-fraude exclui saves recíprocos e contas com < 14d).
    // Idempotente via meta_json.threshold_count. Best-effort: nenhuma falha
    // aqui afeta o sucesso do save.
    if (kind === 'save') {
      try {
        await maybeAwardPublicationSaves(sb, content_id);
      } catch (err) {
        console.warn('[catalog/toggleInteraction] save milestone failed', err);
      }
    }

    return { ok: true, state: 'on' };
  }

  if (action === 'unlike' || action === 'unsave') {
    const kind = action === 'unlike' ? 'like' : 'save';
    await sb
      .from('content_interactions')
      .delete()
      .eq('user_id', userProfileId)
      .eq('content_id', content_id)
      .eq('kind', kind);
    return { ok: true, state: 'off' };
  }

  if (action === 'share') {
    await sb.from('content_interactions').insert({
      user_id: userProfileId,
      content_id,
      kind: 'share_external',
    });
    return { ok: true, state: 'logged' };
  }

  if (action === 'add_to_plan') {
    throw new Error('use_addToPlan_action_for_add_to_plan');
  }

  throw new Error('unknown_action');
}

export async function toggleInteraction(raw: unknown) {
  const sb = await createClient();
  const profileId = await getUserProfileId(sb);
  return toggleInteractionWithClient(sb, profileId, raw);
}

export interface AddToPlanArgs {
  userProfileId: string;
  patientId: string;
  content_id: string;
  kind: 'meal_free' | 'workout_extra';
  date?: string;
  notes?: string;
}

export async function addToPlanWithClient(
  sb: DB,
  args: AddToPlanArgs
): Promise<{ ok: boolean; addition_id?: string; error?: string; resetAt?: string }> {
  const quota = await checkAddToPlanQuota(sb, args.patientId);
  if (!quota.allowed) {
    return { ok: false, error: 'quota_exceeded', resetAt: quota.resetAt.toISOString() };
  }

  const { data: content } = await sb
    .from('content_items')
    .select(
      `
      id, title, kind,
      recipe:content_recipe_details(kcal, protein_g, carb_g, fat_g, meal_type),
      workout:content_workout_details(duration_min, muscle_groups)
    `
    )
    .eq('id', args.content_id)
    .eq('status', 'published')
    .maybeSingle();
  if (!content) return { ok: false, error: 'content_not_found' };

  const date = args.date ?? new Date().toISOString().slice(0, 10);
  const recipe = Array.isArray(content.recipe) ? content.recipe[0] : content.recipe;
  const macros: Record<string, unknown> = {};
  if (args.kind === 'meal_free' && recipe) {
    macros.kcal = recipe.kcal;
    macros.protein_g = recipe.protein_g;
    macros.carb_g = recipe.carb_g;
    macros.fat_g = recipe.fat_g;
    macros.meal_type = recipe.meal_type;
  }

  const { data: addition, error: addErr } = await sb
    .from('daily_checkin_additions')
    .insert({
      patient_id: args.patientId,
      added_on: date,
      kind: args.kind,
      source: 'community_catalog',
      content_id: args.content_id,
      title: content.title,
      macros_json: Object.keys(macros).length ? (macros as Json) : null,
      notes: args.notes ?? null,
    })
    .select('id')
    .single();
  if (addErr || !addition) return { ok: false, error: addErr?.message ?? 'insert_failed' };

  await sb.from('content_interactions').insert({
    user_id: args.userProfileId,
    content_id: args.content_id,
    kind: 'add_to_plan',
    metadata: { date, addition_id: addition.id } as Json,
  });

  return { ok: true, addition_id: addition.id };
}

export async function addToPlan(raw: unknown) {
  const sb = await createClient();
  const profileId = await getUserProfileId(sb);
  const patientId = await getPatientId(sb, profileId);
  const parsed = AddToPlanSchema.parse(raw);
  const result = await addToPlanWithClient(sb, {
    userProfileId: profileId,
    patientId,
    content_id: parsed.content_id,
    kind: parsed.kind,
    date: parsed.date,
    notes: parsed.notes,
  });
  if (result.ok) {
    revalidatePath('/hoje');
    revalidatePath('/meu-plano');
    revalidatePath('/nutricao');
    revalidatePath('/treino');
  }
  return result;
}
