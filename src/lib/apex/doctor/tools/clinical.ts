import type { ApexTool } from "./types";
import { assertPatientOwnership } from "../security";
import type { Database } from "@/types/database";

type AnamneseInsert = Database["public"]["Tables"]["anamneses"]["Insert"];

const listarPacientes: ApexTool = {
  meta: {
    scope: "clinical",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "auto",
    label: "Listar pacientes",
  },
  definition: {
    name: "listar_pacientes",
    description: "Lista pacientes atribuídos ao especialista.",
    input_schema: { type: "object" as const, properties: {}, required: [] },
  },
  async execute(_input, user, supabase) {
    if (!user.doctorId) return { result: "[]" };
    const { data } = await supabase.from("patients")
      .select("id, profiles(name)")
      .eq("assigned_doctor_id", user.doctorId);
    const list = (data ?? []).map((p: { id: string; profiles: { name: string } | null }) => ({
      id: p.id,
      name: (p.profiles as { name: string } | null)?.name ?? "Paciente",
    }));
    return { result: JSON.stringify(list) };
  },
};

const buscarAlimentoBiblioteca: ApexTool = {
  meta: {
    scope: "clinical",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "auto",
    label: "Buscar alimento na biblioteca",
  },
  definition: {
    name: "buscar_alimento_biblioteca",
    description: "Busca alimentos da biblioteca por nome/marca. Use ANTES de criar plano nutricional pra obter food_id e macros precisos. Filtra automaticamente itens em quarentena. Retorna até `limit` resultados (default 8, máx 20). Foods com brand vêm de fabricantes reais (Wickbold, Nestlé etc); foods sem brand são genéricos da TACO.",
    input_schema: { type: "object" as const, properties: {
      query: { type: "string", description: "Termo de busca (nome do alimento ou marca). Ex: 'arroz integral', 'wickbold', 'paçoquita'." },
      limit: { type: "number", description: "Máximo de resultados. Default 8, máx 20." },
    }, required: ["query"] },
  },
  async execute(input, user, supabase) {
    const typed = input as { query: string; limit?: number };
    const limit = Math.min(Math.max(typed.limit ?? 8, 1), 20);
    const term = typed.query.trim().toLowerCase();
    if (!term || term.length < 2) {
      return { result: JSON.stringify({ status: "empty", message: "Query vazia ou muito curta (mín 2 chars)." }) };
    }

    // Busca por nome OU marca, ordenando por relevance grosseira (case-insensitive contém).
    // Inclui públicos visíveis + privados do próprio doctor.
    const baseQuery = supabase
      .from("food_library")
      .select("id, name, brand, category, ref_qty, ref_weight_g, unit, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories, image_url, required_tier, recipe_ingredients")
      .eq("needs_review", false)
      .or(`name.ilike.%${term}%,brand.ilike.%${term}%`)
      .order("name")
      .limit(limit * 3); // pega mais e filtra ownership client-side

    const { data, error } = await baseQuery;
    if (error) return { result: `Erro: ${error.message}` };

    const ownDoctorId = user.doctorId;
    const filtered = (data ?? [])
      .slice(0, limit);

    if (filtered.length === 0) {
      return { result: JSON.stringify({ status: "empty", message: `Nenhum alimento encontrado para "${term}".` }) };
    }

    type FoodRow = NonNullable<typeof data>[number];
    const items = filtered.map((f: FoodRow) => ({
      id: f.id,
      name: f.name,
      brand: f.brand,
      category: f.category,
      ref_qty: f.ref_qty,
      ref_weight_g: f.ref_weight_g,
      unit: f.unit,
      protein_g: Number(f.protein_g),
      fat_g: Number(f.fat_g),
      carbs_g: Number(f.carbs_g),
      fiber_g: f.fiber_g != null ? Number(f.fiber_g) : null,
      sodium_mg: f.sodium_mg != null ? Number(f.sodium_mg) : null,
      calories: Number(f.calories),
      image_url: f.image_url,
      tier: f.required_tier,
      is_recipe: !!f.recipe_ingredients,
    }));

    void ownDoctorId; // referenciado pra evitar lint; RLS ja filtra
    return {
      result: JSON.stringify({
        status: "ok",
        total: items.length,
        items,
        usage_hint: "Pra usar em criar_plano_nutricional, passe `food_id` pra preencher macros/image/brand automaticamente. `quantity` é a porção desejada (ex: 50 para 50g de paçoca).",
      }),
    };
  },
};

const buscarExercicioBiblioteca: ApexTool = {
  meta: {
    scope: "clinical",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "auto",
    label: "Buscar exercício na biblioteca",
  },
  definition: {
    name: "buscar_exercicio_biblioteca",
    description: "Busca exercícios da biblioteca por nome/grupo muscular/equipamento. Use ANTES de criar plano de treino pra obter exercise_id e defaults (sets/reps/rest sugeridos pelo cadastro).",
    input_schema: { type: "object" as const, properties: {
      query: { type: "string", description: "Termo de busca. Ex: 'agachamento', 'peito halter', 'crossover'." },
      muscle_group: { type: "string", description: "Filtro opcional por grupo muscular. Ex: 'peito', 'costas', 'pernas'." },
      limit: { type: "number", description: "Máximo de resultados. Default 8, máx 20." },
    }, required: ["query"] },
  },
  async execute(input, user, supabase) {
    void user;
    const typed = input as { query: string; muscle_group?: string; limit?: number };
    const limit = Math.min(Math.max(typed.limit ?? 8, 1), 20);
    const term = typed.query.trim().toLowerCase();
    if (!term || term.length < 2) {
      return { result: JSON.stringify({ status: "empty", message: "Query vazia ou muito curta (mín 2 chars)." }) };
    }

    let q = supabase
      .from("exercise_library")
      .select("id, name, muscle_group, equipment, default_sets, default_reps, default_rest_seconds, notes, brand, required_tier")
      .or(`name.ilike.%${term}%,muscle_group.ilike.%${term}%,equipment.ilike.%${term}%`)
      .order("name")
      .limit(limit);
    if (typed.muscle_group) q = q.ilike("muscle_group", `%${typed.muscle_group}%`);

    const { data, error } = await q;
    if (error) return { result: `Erro: ${error.message}` };
    if (!data || data.length === 0) {
      return { result: JSON.stringify({ status: "empty", message: `Nenhum exercício encontrado para "${term}".` }) };
    }

    return {
      result: JSON.stringify({
        status: "ok",
        total: data.length,
        items: data.map((e) => ({
          id: e.id,
          name: e.name,
          muscle_group: e.muscle_group,
          equipment: e.equipment,
          default_sets: e.default_sets,
          default_reps: e.default_reps,
          default_rest_seconds: e.default_rest_seconds,
          notes: e.notes,
          brand: e.brand,
          tier: e.required_tier,
        })),
        usage_hint: "Pra usar em criar_plano_treino, passe `exercise_id` pra autopreencher sets/reps/rest. Você ainda pode override esses campos passando os valores explicitamente.",
      }),
    };
  },
};

const criarPlanoNutricional: ApexTool = {
  meta: {
    scope: "clinical",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "approval",
    label: "Criar plano nutricional",
  },
  definition: {
    name: "criar_plano_nutricional",
    description: "Cria plano nutricional completo. RECOMENDADO: chamar buscar_alimento_biblioteca antes pra cada alimento, e passar `food_id` aqui — assim o sistema autopreenche macros, imagem e marca da biblioteca, e o doctor vê o produto real (Wickbold, Nestlé etc). Sem food_id, vira alimento livre só com nome.",
    input_schema: { type: "object" as const, properties: {
      patient_id: { type: "string" }, title: { type: "string" }, valid_from: { type: "string" }, valid_until: { type: "string" },
      meals: { type: "array", items: { type: "object", properties: {
        meal_type: { type: "string" }, time: { type: "string" }, notes: { type: "string" },
        foods: { type: "array", items: { type: "object", properties: {
          food_id: { type: "string", description: "RECOMENDADO: ID retornado por buscar_alimento_biblioteca. Quando presente, autopreenche macros/imagem/marca. Sem ele, alimento vira livre (só nome)." },
          name: { type: "string", description: "Obrigatório quando food_id não é passado. Quando food_id presente, este campo é override do nome da library." },
          quantity: { type: "number", description: "Quantidade na unidade (ex: 50 quando unit='g')." },
          unit: { type: "string", description: "Unidade exibida (g, ml, unidade, fatia, etc)." },
          weight_g: { type: "number", description: "Peso em gramas — usado pra recalcular macros proporcionalmente quando food_id é passado." },
          calories_kcal: { type: "number" }, protein_g: { type: "number" }, carbs_g: { type: "number" }, fat_g: { type: "number" },
        }, required: ["quantity","unit"] } },
      }, required: ["meal_type","foods"] } },
    }, required: ["patient_id","title","valid_from","meals"] },
  },
  summarize(input) {
    const meals = (input.meals as Array<{ foods?: unknown[] }> | undefined) ?? [];
    const foodCount = meals.reduce((n, m) => n + (m.foods?.length ?? 0), 0);
    return `${(input.title as string) ?? "Plano"} — ${meals.length} refeições · ${foodCount} alimentos`;
  },
  async execute(input, user, supabase) {
    if (!user.doctorId) return { result: "Erro: doctor_id não disponível pro usuário atual" };
    type FoodInput = {
      food_id?: string;
      name?: string;
      quantity: number;
      unit: string;
      weight_g?: number;
      calories_kcal?: number;
      protein_g?: number;
      carbs_g?: number;
      fat_g?: number;
    };
    const typed = input as { patient_id: string; title: string; valid_from: string; valid_until?: string; meals: Array<{ meal_type: string; time?: string; notes?: string; foods: FoodInput[] }> };

    const owns = await assertPatientOwnership(supabase, typed.patient_id, user);
    if (!owns.ok) return { result: `Erro: ${owns.reason}` };

    // Pré-fetch dos foods referenciados pelos food_id (uma query por plano)
    const allFoodIds = Array.from(new Set(
      typed.meals.flatMap((m) => m.foods.map((f) => f.food_id).filter((id): id is string => !!id))
    ));
    const libraryMap = new Map<string, {
      id: string; name: string; brand: string | null; category: string | null;
      unit: string | null; ref_weight_g: number; protein_g: number; fat_g: number;
      carbs_g: number; fiber_g: number | null; sodium_mg: number | null;
      calories: number; image_url: string | null;
    }>();
    if (allFoodIds.length > 0) {
      const { data: libFoods } = await supabase
        .from("food_library")
        .select("id, name, brand, category, unit, ref_weight_g, protein_g, fat_g, carbs_g, fiber_g, sodium_mg, calories, image_url")
        .in("id", allFoodIds);
      for (const f of libFoods ?? []) {
        libraryMap.set(f.id, {
          id: f.id, name: f.name, brand: f.brand, category: f.category,
          unit: f.unit, ref_weight_g: Number(f.ref_weight_g) || 100,
          protein_g: Number(f.protein_g), fat_g: Number(f.fat_g),
          carbs_g: Number(f.carbs_g),
          fiber_g: f.fiber_g != null ? Number(f.fiber_g) : null,
          sodium_mg: f.sodium_mg != null ? Number(f.sodium_mg) : null,
          calories: Number(f.calories), image_url: f.image_url,
        });
      }
    }

    const { data: plan, error } = await supabase.from("nutrition_plans").insert({
      patient_id: typed.patient_id, doctor_id: user.doctorId, title: typed.title,
      valid_from: typed.valid_from, valid_until: typed.valid_until ?? null,
    }).select("id").single();
    if (error || !plan) return { result: `Erro: ${error?.message}` };

    for (const meal of typed.meals) {
      const foodsJson = meal.foods.map((f) => {
        const lib = f.food_id ? libraryMap.get(f.food_id) : null;
        const r1 = (n: number) => Math.round(n * 10) / 10;
        if (lib) {
          // Auto-popula da library; usa weight_g pra recalcular proporcionalmente
          const targetWeight = f.weight_g ?? lib.ref_weight_g;
          const ratio = lib.ref_weight_g > 0 ? targetWeight / lib.ref_weight_g : 1;
          return {
            name: f.name ?? lib.name,
            quantity: f.quantity,
            unit: f.unit,
            weight_g: targetWeight,
            protein_g: f.protein_g ?? r1(lib.protein_g * ratio),
            fat_g: f.fat_g ?? r1(lib.fat_g * ratio),
            carbs_g: f.carbs_g ?? r1(lib.carbs_g * ratio),
            calories: f.calories_kcal ?? Math.round(lib.calories * ratio),
            // Snapshot library pra preservar auto-recálculo no builder do doctor
            base_weight_g: lib.ref_weight_g,
            base_protein_g: lib.protein_g,
            base_fat_g: lib.fat_g,
            base_carbs_g: lib.carbs_g,
            base_calories: lib.calories,
            base_fiber_g: lib.fiber_g,
            base_sodium_mg: lib.sodium_mg,
            image_url: lib.image_url,
            brand: lib.brand,
            category: lib.category,
            sourced_from_library: true,
            food_library_id: lib.id,
          };
        }
        return {
          name: f.name ?? "Alimento",
          quantity: f.quantity,
          unit: f.unit,
          weight_g: f.weight_g ?? null,
          protein_g: f.protein_g ?? null,
          fat_g: f.fat_g ?? null,
          carbs_g: f.carbs_g ?? null,
          calories: f.calories_kcal ?? null,
          sourced_from_library: false,
        };
      });
      const { error: me } = await supabase.from("nutrition_plan_meals").insert({
        plan_id: plan.id, meal_type: meal.meal_type, time: meal.time ?? null,
        foods_json: foodsJson, observations: meal.notes ?? null,
      });
      if (me) return { result: `Erro: ${me.message}` };
    }
    const totalFoods = typed.meals.reduce((n, m) => n + m.foods.length, 0);
    const linked = typed.meals.reduce((n, m) => n + m.foods.filter((f) => f.food_id).length, 0);
    return {
      result: `Plano criado: ${typed.meals.length} refeições, ${totalFoods} alimentos (${linked} linkados à biblioteca).`,
      action: `Plano nutricional criado`,
    };
  },
};

const criarPlanoTreino: ApexTool = {
  meta: {
    scope: "clinical",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "approval",
    label: "Criar plano de treino",
  },
  definition: {
    name: "criar_plano_treino",
    description: "Cria plano de treino completo. IMPORTANTE: cada sessão é registrada em um dia da semana específico — use a abreviação pt-BR de 3 letras: 'seg', 'ter', 'qua', 'qui', 'sex', 'sab' ou 'dom'. RECOMENDADO: chamar buscar_exercicio_biblioteca antes pra cada exercício, e passar `exercise_id` aqui — assim sets/reps/rest defaults vêm da biblioteca (você só precisa passar o que quer override).",
    input_schema: { type: "object" as const, properties: {
      patient_id: { type: "string" }, title: { type: "string" }, valid_from: { type: "string" }, valid_until: { type: "string" },
      sessions: { type: "array", items: { type: "object", properties: {
        day_label: { type: "string", enum: ["seg","ter","qua","qui","sex","sab","dom"], description: "Dia da semana — use exatamente: seg, ter, qua, qui, sex, sab ou dom (pt-BR, 3 letras, sem acento)." },
        focus: { type: "string" },
        exercises: { type: "array", items: { type: "object", properties: {
          exercise_id: { type: "string", description: "RECOMENDADO: ID retornado por buscar_exercicio_biblioteca. Quando presente, usa nome/sets/reps/rest defaults da biblioteca (override passando os campos explicitamente)." },
          name: { type: "string", description: "Obrigatório quando exercise_id não é passado." },
          sets: { type: "number", description: "Override do default da biblioteca (quando exercise_id presente)." },
          reps: { type: "string", description: "Override do default. Ex: '8-12', '10', 'AMRAP'." },
          rest_seconds: { type: "number" },
          notes: { type: "string" },
        }, required: [] } },
      }, required: ["day_label","exercises"] } },
    }, required: ["patient_id","title","valid_from","sessions"] },
  },
  summarize(input) {
    const sessions = (input.sessions as Array<{ exercises?: unknown[] }> | undefined) ?? [];
    const exCount = sessions.reduce((n, s) => n + (s.exercises?.length ?? 0), 0);
    return `${(input.title as string) ?? "Plano"} — ${sessions.length} sessões · ${exCount} exercícios`;
  },
  async execute(input, user, supabase) {
    type ExerciseInput = {
      exercise_id?: string;
      name?: string;
      sets?: number;
      reps?: string;
      rest_seconds?: number;
      notes?: string;
    };
    const typed = input as { patient_id: string; title: string; sessions: Array<{ day_label: string; focus?: string; exercises: ExerciseInput[] }> };

    const owns = await assertPatientOwnership(supabase, typed.patient_id, user);
    if (!owns.ok) return { result: `Erro: ${owns.reason}` };

    const VALID_DAYS = new Set(["seg","ter","qua","qui","sex","sab","dom"]);
    for (const session of typed.sessions) {
      if (!VALID_DAYS.has(session.day_label)) {
        return { result: `Erro: day_label inválido "${session.day_label}". Use exatamente um de: seg, ter, qua, qui, sex, sab, dom (pt-BR, 3 letras, sem acento).` };
      }
    }

    // Pré-fetch dos exercises referenciados pelos exercise_id
    const allExIds = Array.from(new Set(
      typed.sessions.flatMap((s) => s.exercises.map((e) => e.exercise_id).filter((id): id is string => !!id))
    ));
    const exMap = new Map<string, { id: string; name: string; default_sets: number | null; default_reps: string | null; default_rest_seconds: number | null; notes: string | null }>();
    if (allExIds.length > 0) {
      const { data: libExs } = await supabase
        .from("exercise_library")
        .select("id, name, default_sets, default_reps, default_rest_seconds, notes")
        .in("id", allExIds);
      for (const e of libExs ?? []) exMap.set(e.id, e);
    }

    const createdByProfileId = user.profileId;
    let totalLinked = 0, totalExercises = 0;
    for (const session of typed.sessions) {
      const { data: plan, error } = await supabase.from("workout_plans").insert({
        patient_id: typed.patient_id,
        title: `${typed.title} — ${session.day_label}`,
        created_by: createdByProfileId,
        day_of_week: session.day_label,
        description: session.focus ?? null,
      }).select("id").single();
      if (error || !plan) return { result: `Erro: ${error?.message}` };
      for (const ex of session.exercises) {
        totalExercises++;
        const lib = ex.exercise_id ? exMap.get(ex.exercise_id) : null;
        if (lib) totalLinked++;
        const name = ex.name ?? lib?.name;
        if (!name) return { result: `Erro: exercício sem nome (passe name ou exercise_id válido)` };
        const sets = ex.sets ?? lib?.default_sets ?? 3;
        const reps = ex.reps ?? lib?.default_reps ?? "10-12";
        const rest = ex.rest_seconds ?? lib?.default_rest_seconds ?? null;
        const notes = ex.notes ?? lib?.notes ?? null;

        const { error: exe } = await supabase.from("workout_plan_exercises").insert({
          plan_id: plan.id, name, sets, reps, rest_seconds: rest, notes,
        });
        if (exe) return { result: `Erro: ${exe.message}` };
      }
    }
    return {
      result: `Treino criado: ${typed.sessions.length} sessões, ${totalExercises} exercícios (${totalLinked} linkados à biblioteca).`,
      action: `Plano de treino criado`,
    };
  },
};

const registrarComposicaoCorporal: ApexTool = {
  meta: {
    scope: "clinical",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "approval",
    label: "Registrar composição corporal",
  },
  definition: {
    name: "registrar_composicao_corporal",
    description: "Registra composição corporal.",
    input_schema: { type: "object" as const, properties: {
      patient_id: { type: "string" }, recorded_at: { type: "string" },
      weight_kg: { type: "number" }, height_cm: { type: "number" },
      body_fat_pct: { type: "number" }, muscle_mass_kg: { type: "number" },
      visceral_fat_level: { type: "number" }, bmi: { type: "number" },
      waist_cm: { type: "number" }, hip_cm: { type: "number" },
      chest_cm: { type: "number" }, arm_cm: { type: "number" },
      forearm_cm: { type: "number" }, thigh_cm: { type: "number" },
      calf_cm: { type: "number" }, neck_cm: { type: "number" },
      method: { type: "string" }, notes: { type: "string" },
    }, required: ["patient_id"] },
  },
  summarize(input) {
    const parts: string[] = [];
    if (input.weight_kg) parts.push(`${input.weight_kg} kg`);
    if (input.body_fat_pct) parts.push(`${input.body_fat_pct}% gordura`);
    if (input.muscle_mass_kg) parts.push(`${input.muscle_mass_kg} kg músculo`);
    return parts.join(" · ") || "Nova medição";
  },
  async execute(input, user, supabase) {
    if (!user.doctorId) return { result: "Erro: doctor_id não disponível pro usuário atual" };
    const typed = input as Record<string, unknown>;

    const owns = await assertPatientOwnership(supabase, typed.patient_id as string, user);
    if (!owns.ok) return { result: `Erro: ${owns.reason}` };

    const { error } = await supabase.from("body_compositions").insert({
      patient_id: typed.patient_id as string, recorded_by: user.doctorId,
      recorded_at: (typed.recorded_at as string) ?? new Date().toISOString().split("T")[0],
      weight_kg: (typed.weight_kg as number) ?? null, height_cm: (typed.height_cm as number) ?? null,
      body_fat_pct: (typed.body_fat_pct as number) ?? null, muscle_mass_kg: (typed.muscle_mass_kg as number) ?? null,
      method: (typed.method as string) ?? null, notes: (typed.notes as string) ?? null,
    });
    if (error) return { result: `Erro: ${error.message}` };
    return { result: "Composição registrada.", action: "Composição registrada" };
  },
};

const atualizarAnamnese: ApexTool = {
  meta: {
    scope: "clinical",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "approval",
    label: "Atualizar anamnese",
  },
  definition: {
    name: "atualizar_anamnese",
    description: "Cria ou atualiza anamnese.",
    input_schema: { type: "object" as const, properties: {
      patient_id: { type: "string" },
      chief_complaint: { type: "string" }, personal_history: { type: "string" }, family_history: { type: "string" },
      medications: { type: "string" }, supplements_used: { type: "string" }, allergies: { type: "string" },
      food_preferences: { type: "string" }, food_aversions: { type: "string" }, meal_times: { type: "string" },
      water_intake_liters: { type: "number" }, intestinal_function: { type: "string" }, urinary_function: { type: "string" },
      menstrual_cycle: { type: "string" }, habits_physical_activity: { type: "string" }, habits_sleep: { type: "string" },
      habits_smoking: { type: "string" }, habits_alcohol: { type: "string" }, observations: { type: "string" },
    }, required: ["patient_id"] },
  },
  summarize(input) {
    const fields = Object.keys(input).filter((k) => k !== "patient_id" && (input as Record<string, unknown>)[k]);
    return `${fields.length} campo(s)`;
  },
  async execute(input, user, supabase) {
    const typed = input as Record<string, unknown>;
    const patient_id = typed.patient_id as string;

    const owns = await assertPatientOwnership(supabase, patient_id, user);
    if (!owns.ok) return { result: `Erro: ${owns.reason}` };

    // Allowlist explícita dos campos da anamnese. Antes era `...rest` espalhado
    // direto da LLM — qualquer key smuggled (doctor_id, id, created_at, etc)
    // ia direto pro upsert. Esse approach trava a superfície de prompt injection
    // (audit P1 #4).
    const ALLOWED: ReadonlySet<string> = new Set([
      "chief_complaint", "personal_history", "family_history",
      "medications", "supplements_used", "allergies",
      "food_preferences", "food_aversions", "meal_times",
      "water_intake_liters", "intestinal_function", "urinary_function",
      "menstrual_cycle",
      "habits_physical_activity", "habits_sleep", "habits_smoking", "habits_alcohol",
      "observations",
    ]);

    const payload: Record<string, unknown> = { patient_id };
    for (const key of Object.keys(typed)) {
      if (ALLOWED.has(key)) payload[key] = typed[key];
    }

    // A allowlist garante que as keys batem com colunas reais da tabela;
    // cast pro tipo gerado do Supabase pra satisfazer o type-check do upsert.
    const { error } = await supabase
      .from("anamneses")
      .upsert(payload as AnamneseInsert, { onConflict: "patient_id" });
    if (error) return { result: `Erro: ${error.message}` };
    return { result: "Anamnese salva.", action: "Anamnese atualizada" };
  },
};

const listarAppointmentsProximos: ApexTool = {
  meta: {
    scope: "clinical",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "auto",
    label: "Listar appointments próximos",
  },
  definition: {
    name: "listar_appointments_proximos",
    description: "Lista as próximas consultas do doctor (confirmadas, aguardando pagamento, pré-reservadas). Útil pra perguntas tipo 'quem vem hoje?', 'agenda de amanhã', 'consultas dessa semana'. Read-only.",
    input_schema: {
      type: "object" as const,
      properties: {
        from_date: { type: "string", description: "Data inicial YYYY-MM-DD. OPCIONAL — default = hoje." },
        to_date: { type: "string", description: "Data final YYYY-MM-DD. OPCIONAL — default = from_date + 7 dias." },
        statuses: {
          type: "array",
          items: { type: "string", enum: ["confirmed", "aguardando_pagamento", "pre_reservado"] },
          description: "Status a incluir. OPCIONAL — default = todos os 3 (futuro confirmado + pendente).",
        },
        limit: { type: "number", description: "Máximo de appointments. OPCIONAL — default 50, máx 200." },
      },
      required: [],
    },
  },
  summarize(input) {
    const i = input as { from_date?: string; to_date?: string; statuses?: string[] };
    const range = i.from_date && i.to_date ? `${i.from_date} a ${i.to_date}` : i.from_date ? `a partir de ${i.from_date}` : "próximos 7 dias";
    const statuses = i.statuses && i.statuses.length > 0 ? ` · ${i.statuses.join(",")}` : "";
    return `Listar appointments · ${range}${statuses}`;
  },
  async execute(input, user, supabase) {
    type Input = { from_date?: string; to_date?: string; statuses?: string[]; limit?: number };
    const i = input as Input;

    if (!user.doctorId) {
      return { result: "Erro: doctor não encontrado pro usuário atual." };
    }
    const doctorId = user.doctorId;

    const today = new Date().toISOString().slice(0, 10);
    const fromDate = i.from_date && /^\d{4}-\d{2}-\d{2}$/.test(i.from_date) ? i.from_date : today;
    const fromDateObj = new Date(`${fromDate}T00:00:00`);
    const defaultTo = new Date(fromDateObj.getTime() + 7 * 86_400_000).toISOString().slice(0, 10);
    const toDate = i.to_date && /^\d{4}-\d{2}-\d{2}$/.test(i.to_date) ? i.to_date : defaultTo;
    const statuses = (i.statuses && i.statuses.length > 0)
      ? i.statuses
      : ["confirmed", "aguardando_pagamento", "pre_reservado"];
    const limit = Math.min(Math.max(i.limit ?? 50, 1), 200);

    const { data, error } = await supabase
      .from("appointments")
      .select(`
        id, type, status, notes,
        slot:available_slots!appointments_slot_id_fkey (date, time, duration_min),
        patient:patients!appointments_patient_id_fkey (id, profiles!patients_profile_id_fkey (name, phone))
      `)
      .eq("doctor_id", doctorId)
      .in("status", statuses)
      .order("created_at", { ascending: true })
      .limit(limit * 3);

    if (error) {
      console.error("[listar_appointments_proximos] query error", error);
      return { result: "Erro ao consultar appointments." };
    }

    type Row = {
      id: string;
      type: string;
      status: string;
      notes: string | null;
      slot: { date: string; time: string; duration_min: number } | { date: string; time: string; duration_min: number }[] | null;
      patient: { id: string; profiles: { name: string; phone: string | null } | { name: string; phone: string | null }[] | null } | { id: string; profiles: { name: string; phone: string | null } | { name: string; phone: string | null }[] | null }[] | null;
    };

    const rows: Array<{ id: string; date: string; time: string; duration: number; type: string; status: string; patient_name: string; patient_phone: string | null; notes: string | null }> = [];
    for (const r of (data ?? []) as Row[]) {
      const slot = Array.isArray(r.slot) ? r.slot[0] : r.slot;
      if (!slot) continue;
      if (slot.date < fromDate || slot.date > toDate) continue;
      const patient = Array.isArray(r.patient) ? r.patient[0] : r.patient;
      const profile = patient?.profiles ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;
      rows.push({
        id: r.id,
        date: slot.date,
        time: slot.time.slice(0, 5),
        duration: slot.duration_min,
        type: r.type,
        status: r.status,
        patient_name: profile?.name ?? "Paciente",
        patient_phone: profile?.phone ?? null,
        notes: r.notes,
      });
    }

    rows.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const trimmed = rows.slice(0, limit);

    if (trimmed.length === 0) {
      return {
        result: JSON.stringify({
          status: "empty",
          from: fromDate,
          to: toDate,
          message: `Sem appointments entre ${fromDate} e ${toDate} pros status ${statuses.join(", ")}.`,
        }),
      };
    }

    const grouped = new Map<string, typeof trimmed>();
    for (const r of trimmed) {
      const arr = grouped.get(r.date) ?? [];
      arr.push(r);
      grouped.set(r.date, arr);
    }

    const dayLabels: Record<number, string> = {
      0: "Domingo", 1: "Segunda", 2: "Terça", 3: "Quarta", 4: "Quinta", 5: "Sexta", 6: "Sábado",
    };
    const typeLabels: Record<string, string> = {
      primeira_consulta: "1ª consulta",
      retorno: "retorno",
      reagendamento: "reagendamento",
    };
    const statusLabels: Record<string, string> = {
      confirmed: "confirmada",
      aguardando_pagamento: "aguard. pagto",
      pre_reservado: "pré-reservada",
    };

    const days = Array.from(grouped.entries()).map(([date, items]) => {
      const dt = new Date(`${date}T12:00:00`);
      const dayLabel = dayLabels[dt.getDay()] ?? "";
      const ddmm = `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}`;
      const list = items.map((it) => {
        const t = typeLabels[it.type] ?? it.type;
        const s = statusLabels[it.status] ?? it.status;
        return `${it.time} ${it.patient_name} (${t}, ${s})`;
      }).join("\n  ");
      return `${dayLabel} ${ddmm}:\n  ${list}`;
    });

    return {
      result: JSON.stringify({
        status: "ok",
        from: fromDate,
        to: toDate,
        total: trimmed.length,
        days,
        message: `${trimmed.length} appointment${trimmed.length > 1 ? "s" : ""} entre ${fromDate} e ${toDate}.`,
      }),
    };
  },
};

/**
 * Calcula necessidade energética + split de macronutrientes pelo paciente
 * selecionado, determinístico via biblioteca interna. Sai do "LLM faz conta
 * de cabeça" e entra num cálculo auditável que cita a fórmula usada.
 */
const calcularNecessidadesNutricionais: ApexTool = {
  meta: {
    scope: "clinical",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "auto",
    label: "Calcular necessidades nutricionais",
  },
  definition: {
    name: "calcular_necessidades_nutricionais",
    description: "Calcula TMB (taxa metabólica basal), GET (gasto energético total), kcal-alvo e split de macros (proteína/gordura/carbo em g) usando fórmulas validadas (Mifflin-St Jeor 1990, Harris-Benedict 1984 revisada, Katch-McArdle 1996). Determinístico — sem alucinação. Cita fórmula e ajustes no resultado. USE antes de criar_plano_nutricional pra escolher o alvo calórico com embasamento.",
    input_schema: {
      type: "object" as const,
      properties: {
        patient_id: { type: "string", description: "ID do paciente. Sexo, idade e altura são puxados da ficha; peso e %gordura da composição mais recente." },
        formula: {
          type: "string",
          enum: ["mifflin", "harris", "katch"],
          description: "Mifflin-St Jeor (padrão; mais acurada na maioria dos casos), Harris-Benedict (revisada Roza-Shizgal), Katch-McArdle (requer %gordura, ideal pra atletas e composição conhecida).",
        },
        activity_factor: {
          type: "number",
          description: "Fator de atividade física (PAL). Sedentário=1.2 · Leve=1.375 · Moderado=1.55 · Intenso=1.725 · Muito intenso=1.9 (Harris-Benedict 1919, mantido pelo Institute of Medicine 2005).",
        },
        goal: {
          type: "string",
          enum: ["emagrecimento_agressivo", "emagrecimento", "manutencao", "hipertrofia_leve", "hipertrofia"],
          description: "Ajusta kcal a partir do GET: -500 / -300 / 0 / +200 / +400. Déficit ≥500 kcal/dia preserva massa magra apenas com proteína >=1.6 g/kg + treino resistido (ISSN 2017).",
        },
        protein_g_per_kg: {
          type: "number",
          description: "g de proteína por kg de peso corporal. Range típico: 1.2 (sedentário) – 1.6 (recreativo) – 2.0 (hipertrofia/cutting) – 2.4 (atleta cutting agressivo). ISSN Position Stand 2017.",
        },
        fat_pct_of_kcal: {
          type: "number",
          description: "% das calorias-alvo vindas de gordura. Mínimo recomendado: 20-25% (IOM/AMDR). Default sugerido: 30.",
        },
        weight_kg_override: { type: "number", description: "Opcional: usa esse peso em vez da composição mais recente." },
        body_fat_pct_override: { type: "number", description: "Opcional: %gordura — obrigatório se formula=katch." },
      },
      required: ["patient_id", "formula", "activity_factor", "goal", "protein_g_per_kg", "fat_pct_of_kcal"],
    },
  },
  async execute(input, user, supabase) {
    type Input = {
      patient_id: string;
      formula: "mifflin" | "harris" | "katch";
      activity_factor: number;
      goal: keyof typeof GOAL_DELTAS;
      protein_g_per_kg: number;
      fat_pct_of_kcal: number;
      weight_kg_override?: number;
      body_fat_pct_override?: number;
    };
    const GOAL_DELTAS = {
      emagrecimento_agressivo: -500,
      emagrecimento: -300,
      manutencao: 0,
      hipertrofia_leve: 200,
      hipertrofia: 400,
    } as const;
    const i = input as Input;

    const owns = await assertPatientOwnership(supabase, i.patient_id, user);
    if (!owns.ok) return { result: `Erro: ${owns.reason}` };

    const { data: pat } = await supabase
      .from("patients")
      .select("birth_date, sex, height_cm, current_weight_kg")
      .eq("id", i.patient_id)
      .maybeSingle();
    if (!pat) return { result: "Erro: paciente não encontrado" };
    if (!pat.birth_date || !pat.sex || !pat.height_cm) {
      return { result: "Erro: paciente sem idade/sexo/altura cadastrados — preencha a ficha antes." };
    }

    const today = new Date();
    const birth = new Date(pat.birth_date);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;

    // Composição mais recente
    const { data: comp } = await supabase
      .from("body_compositions")
      .select("weight_kg, body_fat_pct, recorded_at")
      .eq("patient_id", i.patient_id)
      .order("recorded_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const weightKg = i.weight_kg_override ?? comp?.weight_kg ?? pat.current_weight_kg;
    if (!weightKg) return { result: "Erro: sem peso registrado (composição ou ficha) e nenhum override passado." };
    const bodyFatPct = i.body_fat_pct_override ?? comp?.body_fat_pct ?? null;

    if (i.formula === "katch" && bodyFatPct == null) {
      return { result: "Erro: fórmula Katch-McArdle exige %gordura. Passe body_fat_pct_override ou troque pra mifflin/harris." };
    }
    if (pat.sex !== "male" && pat.sex !== "female") {
      return { result: "Erro: paciente.sex precisa ser 'male' ou 'female'." };
    }

    // Cálculos
    let bmr: number;
    let formulaCitation: string;
    const w = Number(weightKg);
    const h = Number(pat.height_cm);
    const bf = bodyFatPct != null ? Number(bodyFatPct) : null;

    if (i.formula === "katch" && bf != null) {
      const lean = w * (1 - bf / 100);
      bmr = 370 + 21.6 * lean;
      formulaCitation = "Katch-McArdle (1996) — TMB = 370 + 21.6 × massa magra";
    } else if (i.formula === "harris") {
      bmr = pat.sex === "male"
        ? 88.362 + 13.397 * w + 4.799 * h - 5.677 * age
        : 447.593 + 9.247 * w + 3.098 * h - 4.330 * age;
      formulaCitation = "Harris-Benedict revisada por Roza & Shizgal (1984)";
    } else {
      bmr = pat.sex === "male"
        ? 10 * w + 6.25 * h - 5 * age + 5
        : 10 * w + 6.25 * h - 5 * age - 161;
      formulaCitation = "Mifflin-St Jeor (1990) — Am J Clin Nutr 51(2):241-7";
    }

    const tdee = bmr * i.activity_factor;
    const delta = GOAL_DELTAS[i.goal];
    const targetKcal = tdee + delta;

    const proteinG = i.protein_g_per_kg * w;
    const proteinKcal = proteinG * 4;
    const fatKcal = (i.fat_pct_of_kcal / 100) * targetKcal;
    const fatG = fatKcal / 9;
    const carbsKcalRaw = targetKcal - proteinKcal - fatKcal;

    // Inputs inconsistentes: proteína + gordura já consumiram TODAS as kcal-alvo.
    // Em vez de zerar carbo silenciosamente (que faria o LLM criar um plano sem
    // carboidrato), retornamos erro explicativo pra o agente ajustar inputs.
    if (carbsKcalRaw < targetKcal * 0.05) {
      return {
        result: JSON.stringify({
          status: "macro_conflict",
          message: `Inputs inconsistentes: proteína (${Math.round(proteinKcal)} kcal) + gordura (${Math.round(fatKcal)} kcal) = ${Math.round(proteinKcal + fatKcal)} kcal sobra <5% pra carbo do alvo ${Math.round(targetKcal)} kcal. Reduza protein_g_per_kg ou fat_pct_of_kcal pra ter ao menos 5-10% das kcal em carboidrato (recomendação AMDR mínimo de 45%, exceção em low-carb terapêutico onde 10-20% é aceitável sob acompanhamento).`,
          debug: {
            target_kcal: Math.round(targetKcal),
            protein_kcal: Math.round(proteinKcal),
            fat_kcal: Math.round(fatKcal),
            sobrou_pra_carbo_kcal: Math.round(carbsKcalRaw),
          },
        }),
      };
    }
    const carbsKcal = Math.max(0, carbsKcalRaw);
    const carbsG = carbsKcal / 4;

    const bmi = h > 0 ? w / Math.pow(h / 100, 2) : 0;

    return {
      result: JSON.stringify({
        status: "ok",
        idade: age,
        sexo: pat.sex,
        peso_kg: Math.round(w * 10) / 10,
        altura_cm: Math.round(h),
        body_fat_pct: bf,
        imc: Math.round(bmi * 10) / 10,
        formula: i.formula,
        fonte: formulaCitation,
        tmb_kcal: Math.round(bmr),
        fator_atividade: i.activity_factor,
        get_kcal: Math.round(tdee),
        objetivo: i.goal,
        ajuste_kcal: delta,
        kcal_alvo: Math.round(targetKcal),
        macros: {
          proteina_g: Math.round(proteinG),
          proteina_g_per_kg: i.protein_g_per_kg,
          proteina_kcal: Math.round(proteinKcal),
          gordura_g: Math.round(fatG),
          gordura_pct_kcal: i.fat_pct_of_kcal,
          gordura_kcal: Math.round(fatKcal),
          carbo_g: Math.round(carbsG),
          carbo_kcal: Math.round(carbsKcal),
        },
        observacoes: bf == null
          ? "Sem %gordura disponível — considere medir pra usar Katch-McArdle (mais preciso em atletas e composição conhecida)."
          : null,
        usage_hint: "Use estes valores em criar_plano_nutricional. Cite a fórmula no resumo pro paciente.",
      }),
    };
  },
};

export const CLINICAL_TOOLS: ApexTool[] = [
  listarPacientes,
  buscarAlimentoBiblioteca,
  buscarExercicioBiblioteca,
  calcularNecessidadesNutricionais,
  criarPlanoNutricional,
  criarPlanoTreino,
  registrarComposicaoCorporal,
  atualizarAnamnese,
  listarAppointmentsProximos,
];
