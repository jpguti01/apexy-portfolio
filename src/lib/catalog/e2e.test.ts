import { describe, it, expect, beforeAll } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import {
  publishRecipeWithClient,
  toggleInteractionWithClient,
  addToPlanWithClient,
} from './actions';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const skip = !SUPABASE_URL || !SERVICE_KEY;

describe.skipIf(skip)('catalog e2e — publicar → salvar → adicionar ao plano → quota', () => {
  let admin: SupabaseClient<Database>;

  let creatorProfileId: string;
  let consumerProfileId: string;
  let consumerPatientId: string;
  let contentId: string;

  const stamp = Date.now();

  beforeAll(async () => {
    admin = createClient(SUPABASE_URL!, SERVICE_KEY!) as SupabaseClient<Database>;
    const { data: creator, error: cErr } = await admin
      .from('profiles')
      .insert({
        user_id: crypto.randomUUID(),
        role: 'patient',
        name: 'E2E Creator',
      })
      .select('id')
      .single();
    if (cErr || !creator) throw new Error(`creator_profile_insert_failed: ${cErr?.message}`);
    creatorProfileId = creator.id;

    await admin.from('creator_profiles').insert({
      profile_id: creatorProfileId,
      handle: `e2e_${stamp}`.slice(0, 20),
    });

    const { data: consumer, error: conErr } = await admin
      .from('profiles')
      .insert({
        user_id: crypto.randomUUID(),
        role: 'patient',
        name: 'E2E Consumer',
      })
      .select('id')
      .single();
    if (conErr || !consumer) throw new Error(`consumer_profile_insert_failed: ${conErr?.message}`);
    consumerProfileId = consumer.id;

    const { data: p, error: pErr } = await admin
      .from('patients')
      .insert({ profile_id: consumerProfileId, goal: 'emagrecer', subscription_tier: 'free' })
      .select('id')
      .single();
    if (pErr || !p) throw new Error(`patient_insert_failed: ${pErr?.message}`);
    consumerPatientId = p.id;
  });

  it('publica receita via publishRecipeWithClient', async () => {
    const res = await publishRecipeWithClient(admin, creatorProfileId, {
      title: `Panqueca E2E ${stamp}`,
      description: 'teste de integração',
      servings: 1,
      meal_type: 'breakfast',
      prep_min: 10,
      macros: { kcal: 250, protein_g: 10, carb_g: 40, fat_g: 5 },
      ingredients: [{ food_name: 'Banana', amount: '1 un' }],
      steps: [{ text: 'Amassar' }, { text: 'Grelhar' }],
      tag_slugs: [],
      diet_flags: [],
    });
    expect(res.content_id).toBeTruthy();
    expect(res.slug).toMatch(/panqueca/);
    contentId = res.content_id;
  });

  it('consumidor salva o conteúdo', async () => {
    const res = await toggleInteractionWithClient(admin, consumerProfileId, {
      content_id: contentId,
      action: 'save',
    });
    expect(res.ok).toBe(true);
    expect(res.state).toBe('on');
  });

  it('consumidor adiciona ao plano → cria linha em daily_checkin_additions', async () => {
    const res = await addToPlanWithClient(admin, {
      userProfileId: consumerProfileId,
      patientId: consumerPatientId,
      content_id: contentId,
      kind: 'meal_free',
    });
    expect(res.ok).toBe(true);
    expect(res.addition_id).toBeTruthy();

    const { data } = await admin
      .from('daily_checkin_additions')
      .select('id, source, content_id')
      .eq('id', res.addition_id!)
      .single();
    expect(data?.source).toBe('community_catalog');
    expect(data?.content_id).toBe(contentId);
  });

  it('4ª adição no mês (FREE cap=3) retorna quota_exceeded', async () => {
    const extraIds: string[] = [];
    for (let i = 0; i < 2; i++) {
      const { data: c, error } = await admin
        .from('content_items')
        .insert({
          creator_id: creatorProfileId,
          kind: 'recipe',
          title: `E2E extra ${stamp}-${i}`,
          slug: `e2e-extra-${stamp}-${i}`,
          status: 'published',
          published_at: new Date().toISOString(),
        })
        .select('id')
        .single();
      if (error || !c) throw new Error(`extra_insert_failed: ${error?.message}`);
      extraIds.push(c.id);

      const r = await addToPlanWithClient(admin, {
        userProfileId: consumerProfileId,
        patientId: consumerPatientId,
        content_id: c.id,
        kind: 'meal_free',
      });
      expect(r.ok).toBe(true);
    }

    const { data: over, error } = await admin
      .from('content_items')
      .insert({
        creator_id: creatorProfileId,
        kind: 'recipe',
        title: `E2E over ${stamp}`,
        slug: `e2e-over-${stamp}`,
        status: 'published',
        published_at: new Date().toISOString(),
      })
      .select('id')
      .single();
    if (error || !over) throw new Error(`over_insert_failed: ${error?.message}`);

    const res = await addToPlanWithClient(admin, {
      userProfileId: consumerProfileId,
      patientId: consumerPatientId,
      content_id: over.id,
      kind: 'meal_free',
    });
    expect(res.ok).toBe(false);
    expect(res.error).toBe('quota_exceeded');
    expect(res.resetAt).toBeTruthy();
  });
});
