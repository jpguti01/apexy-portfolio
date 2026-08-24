import { describe, it, expect } from 'vitest';
import {
  toggleInteractionWithClient,
  addToPlanWithClient,
  publishRecipeWithClient,
  publishWorkoutWithClient,
} from './actions';

type Row = { data: unknown; error: unknown };

function chain(result: Row): Record<string, unknown> {
  const self: Record<string, unknown> = {};
  const fn = () => self;
  for (const k of ['select', 'eq', 'in', 'lt', 'gte', 'lte', 'order', 'limit', 'delete']) {
    self[k] = fn;
  }
  self.maybeSingle = async () => result;
  self.single = async () => result;
  (self as { then: unknown }).then = (r: (v: Row) => unknown) => Promise.resolve(r(result));
  return self;
}

function table(
  handlers: Partial<
    Record<'select' | 'insert' | 'delete' | 'update', (arg?: unknown) => Record<string, unknown>>
  >
) {
  return {
    select: handlers.select ?? (() => chain({ data: null, error: null })),
    insert: handlers.insert ?? (() => chain({ data: { id: 'new-id' }, error: null })),
    delete: handlers.delete ?? (() => chain({ data: null, error: null })),
  };
}

const USER = '11111111-1111-4111-8111-111111111111';
const CONTENT = '22222222-2222-4222-8222-222222222222';

describe('toggleInteractionWithClient', () => {
  it('save when no existing row: inserts and returns state=on', async () => {
    let inserted: unknown = null;
    const sb = {
      from: (t: string) => {
        if (t === 'content_interactions') {
          return table({
            select: () => chain({ data: null, error: null }),
            insert: (payload) => {
              inserted = payload;
              return chain({ data: { id: 'i1' }, error: null });
            },
          });
        }
        return table({});
      },
    } as never;
    const r = await toggleInteractionWithClient(sb, USER, {
      content_id: CONTENT,
      action: 'save',
    });
    expect(r).toEqual({ ok: true, state: 'on' });
    expect(inserted).toMatchObject({ user_id: USER, content_id: CONTENT, kind: 'save' });
  });

  it('like when already exists: idempotent, no insert', async () => {
    let insertCalled = false;
    const sb = {
      from: (t: string) => {
        if (t === 'content_interactions') {
          return table({
            select: () => chain({ data: { id: 'already' }, error: null }),
            insert: () => {
              insertCalled = true;
              return chain({ data: null, error: null });
            },
          });
        }
        return table({});
      },
    } as never;
    const r = await toggleInteractionWithClient(sb, USER, {
      content_id: CONTENT,
      action: 'like',
    });
    expect(r.state).toBe('on');
    expect(insertCalled).toBe(false);
  });

  it('unsave: deletes and returns state=off', async () => {
    let deleteCalled = false;
    const sb = {
      from: () =>
        table({
          delete: () => {
            deleteCalled = true;
            return chain({ data: null, error: null });
          },
        }),
    } as never;
    const r = await toggleInteractionWithClient(sb, USER, {
      content_id: CONTENT,
      action: 'unsave',
    });
    expect(r.state).toBe('off');
    expect(deleteCalled).toBe(true);
  });

  it('share: inserts share_external interaction and returns logged', async () => {
    let inserted: { kind?: string } = {};
    const sb = {
      from: () =>
        table({
          insert: (payload) => {
            inserted = payload as { kind?: string };
            return chain({ data: { id: 'i' }, error: null });
          },
        }),
    } as never;
    const r = await toggleInteractionWithClient(sb, USER, {
      content_id: CONTENT,
      action: 'share',
    });
    expect(r.state).toBe('logged');
    expect(inserted.kind).toBe('share_external');
  });

  it('add_to_plan: throws (use addToPlan)', async () => {
    const sb = { from: () => table({}) } as never;
    await expect(
      toggleInteractionWithClient(sb, USER, {
        content_id: CONTENT,
        action: 'add_to_plan',
      })
    ).rejects.toThrow();
  });
});

describe('addToPlanWithClient', () => {
  it('quota exceeded: returns error=quota_exceeded with resetAt', async () => {
    const sb = {
      from: (t: string) => {
        if (t === 'patients') {
          return table({
            select: () => chain({ data: { id: 'pat1', subscription_tier: 'free' }, error: null }),
          });
        }
        if (t === 'daily_checkin_additions') {
          const q: Record<string, unknown> = {};
          const fn = () => q;
          q.select = fn; q.eq = fn; q.gte = fn;
          (q as { lte: () => Promise<Row> }).lte = () =>
            Promise.resolve({ count: 10, error: null } as unknown as Row);
          return q;
        }
        return table({});
      },
    } as never;

    const res = await addToPlanWithClient(sb, {
      userProfileId: USER,
      patientId: 'pat1',
      content_id: CONTENT,
      kind: 'meal_free',
    });
    expect(res.ok).toBe(false);
    expect(res.error).toBe('quota_exceeded');
    expect(typeof res.resetAt).toBe('string');
  });

  it('content_not_found: when select returns null', async () => {
    const sb = {
      from: (t: string) => {
        if (t === 'patients') {
          return table({
            select: () => chain({ data: { id: 'pat1', subscription_tier: 'pro' }, error: null }),
          });
        }
        if (t === 'content_items') {
          return table({ select: () => chain({ data: null, error: null }) });
        }
        return table({});
      },
    } as never;

    const res = await addToPlanWithClient(sb, {
      userProfileId: USER,
      patientId: 'pat1',
      content_id: CONTENT,
      kind: 'meal_free',
    });
    expect(res.ok).toBe(false);
    expect(res.error).toBe('content_not_found');
  });
});

// ----------------------------------------------------------------------------
// Doctor publishing (faixa=expert) — TDD red phase.
//
// Estes testes descrevem a API estendida que será implementada na Task 7:
//
//   publishRecipeWithClient(sb, profileId, payload, opts?)
//   publishWorkoutWithClient(sb, profileId, payload, opts?)
//
// onde opts = { creatorRole: 'doctor'|'patient'|'admin'|null, creatorProfileId }
//
// Comportamento esperado:
//  - creatorRole='doctor'  → força faixa='expert' no INSERT em content_items
//  - creatorRole='patient' → força faixa='community' (sobrepõe payload)
//  - creatorRole='doctor'  → exige description >= 50 chars (else throw)
//  - creatorRole='doctor'  → exige cover_url truthy (else throw)
//  - creatorRole='doctor'  → NÃO retorna tokenEarn (gate é só pra paciente)
//
// Esses testes intencionalmente FALHAM antes da Task 7 (TDD red).
// ----------------------------------------------------------------------------

const PROFILE_DOC = '33333333-3333-4333-8333-333333333333';
const PROFILE_PAT = '44444444-4444-4444-8444-444444444444';
const COVER_URL = 'https://cdn.example.com/cover.jpg';
const DOC_DESC =
  'Receita profissional desenvolvida pela equipe clínica, com macros revisados e adequada ao plano nutricional padrão.';

type Inserted = { table: string; payload: unknown };

function makePublishHarness() {
  const inserts: Inserted[] = [];
  const sb = {
    from: (t: string) => {
      if (t === 'creator_profiles') {
        return table({
          select: () => chain({ data: { profile_id: 'creator-row' }, error: null }),
        });
      }
      if (t === 'content_items') {
        return table({
          // resolveUniqueSlug → checa slug existente.
          select: () => chain({ data: null, error: null }),
          insert: (payload) => {
            inserts.push({ table: t, payload });
            return chain({ data: { id: 'content-1' }, error: null });
          },
        });
      }
      if (t === 'patients') {
        // Sem patient → nenhum tokenEarn.
        return table({ select: () => chain({ data: null, error: null }) });
      }
      // Demais tabelas (recipe details / steps / ingredients / tags etc) — no-op.
      return table({
        insert: (payload) => {
          inserts.push({ table: t, payload });
          return chain({ data: null, error: null });
        },
      });
    },
  } as never;
  return { sb, inserts };
}

function validRecipePayload(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Receita teste profissional',
    description: DOC_DESC,
    cover_url: COVER_URL,
    servings: 2,
    // 3 ingredientes pra passar o quality gate (`too_few_ingredients`).
    ingredients: [
      { food_name: 'Arroz', amount: '100g' },
      { food_name: 'Frango', amount: '120g' },
      { food_name: 'Brócolis', amount: '80g' },
    ],
    steps: [{ text: 'Cozinhar tudo e servir.' }],
    tag_slugs: [],
    diet_flags: [],
    ...overrides,
  };
}

function validWorkoutPayload(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Treino teste',
    description: DOC_DESC,
    cover_url: COVER_URL,
    duration_min: 30,
    muscle_groups: ['peito'],
    exercises: [{ name: 'Supino', sets: 3, reps: '10' }],
    tag_slugs: [],
    ...overrides,
  };
}

describe('publishRecipeWithClient — modo doctor (faixa=expert)', () => {
  it('publica receita com faixa=expert quando creatorRole=doctor', async () => {
    const { sb, inserts } = makePublishHarness();

    await publishRecipeWithClient(
      sb,
      PROFILE_DOC,
      validRecipePayload(),
      { creatorRole: 'doctor', creatorProfileId: PROFILE_DOC } as never
    );

    const itemInsert = inserts.find((i) => i.table === 'content_items');
    expect(itemInsert).toBeDefined();
    expect(itemInsert?.payload).toMatchObject({ faixa: 'expert' });
  });

  it('rejeita receita doctor com description < 50 chars', async () => {
    const { sb } = makePublishHarness();

    await expect(
      publishRecipeWithClient(
        sb,
        PROFILE_DOC,
        validRecipePayload({ description: 'curta' }),
        { creatorRole: 'doctor', creatorProfileId: PROFILE_DOC } as never
      )
    ).rejects.toThrow(/description.*50/);
  });

  it('rejeita receita doctor sem cover_url', async () => {
    const { sb } = makePublishHarness();

    await expect(
      publishRecipeWithClient(
        sb,
        PROFILE_DOC,
        validRecipePayload({ cover_url: undefined }),
        { creatorRole: 'doctor', creatorProfileId: PROFILE_DOC } as never
      )
    ).rejects.toThrow(/cover_url/);
  });

  it('NÃO retorna tokenEarn nem consulta patients quando creatorRole=doctor', async () => {
    // Em modo doctor, a Task 7 deve pular TODO o caminho de token earn —
    // inclusive o lookup `from('patients').select('id').eq('profile_id', ...)`
    // que hoje sempre acontece pra resolver o patient_id do creator.
    const inserts: Inserted[] = [];
    let patientsLookups = 0;
    const sb = {
      from: (t: string) => {
        if (t === 'creator_profiles') {
          return table({
            select: () => chain({ data: { profile_id: 'creator-row' }, error: null }),
          });
        }
        if (t === 'content_items') {
          return table({
            select: () => chain({ data: null, error: null }),
            insert: (payload) => {
              inserts.push({ table: t, payload });
              return chain({ data: { id: 'content-1' }, error: null });
            },
          });
        }
        if (t === 'patients') {
          patientsLookups += 1;
          return table({
            select: () => chain({ data: { id: 'patient-doc-1' }, error: null }),
          });
        }
        return table({
          insert: (payload) => {
            inserts.push({ table: t, payload });
            return chain({ data: null, error: null });
          },
        });
      },
    } as never;

    const result = await publishRecipeWithClient(
      sb,
      PROFILE_DOC,
      validRecipePayload(),
      { creatorRole: 'doctor', creatorProfileId: PROFILE_DOC } as never
    );

    expect(result.tokenEarn).toBeUndefined();
    // Doctor não passa pelo fluxo de tokens — nenhum lookup em `patients`.
    expect(patientsLookups).toBe(0);
  });

  it('força faixa=community quando creatorRole=patient mesmo se payload tenta expert', async () => {
    const { sb, inserts } = makePublishHarness();

    await publishRecipeWithClient(
      sb,
      PROFILE_PAT,
      // Paciente tentando forjar faixa=expert no payload.
      validRecipePayload({ faixa: 'expert' }),
      { creatorRole: 'patient', creatorProfileId: PROFILE_PAT } as never
    );

    const itemInsert = inserts.find((i) => i.table === 'content_items');
    expect(itemInsert).toBeDefined();
    expect(itemInsert?.payload).toMatchObject({ faixa: 'community' });
  });
});

describe('publishWorkoutWithClient — modo doctor (faixa=expert)', () => {
  it('publica treino com faixa=expert quando creatorRole=doctor', async () => {
    const { sb, inserts } = makePublishHarness();

    await publishWorkoutWithClient(
      sb,
      PROFILE_DOC,
      validWorkoutPayload(),
      { creatorRole: 'doctor', creatorProfileId: PROFILE_DOC } as never
    );

    const itemInsert = inserts.find((i) => i.table === 'content_items');
    expect(itemInsert).toBeDefined();
    expect(itemInsert?.payload).toMatchObject({ faixa: 'expert' });
  });

  it('rejeita treino doctor com description < 50 chars', async () => {
    const { sb } = makePublishHarness();

    await expect(
      publishWorkoutWithClient(
        sb,
        PROFILE_DOC,
        validWorkoutPayload({ description: 'curta' }),
        { creatorRole: 'doctor', creatorProfileId: PROFILE_DOC } as never
      )
    ).rejects.toThrow(/description.*50/);
  });

  it('rejeita treino doctor sem cover_url', async () => {
    const { sb } = makePublishHarness();

    await expect(
      publishWorkoutWithClient(
        sb,
        PROFILE_DOC,
        validWorkoutPayload({ cover_url: undefined }),
        { creatorRole: 'doctor', creatorProfileId: PROFILE_DOC } as never
      )
    ).rejects.toThrow(/cover_url/);
  });
});
