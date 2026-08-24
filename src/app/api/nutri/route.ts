import { type NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import Anthropic from "@anthropic-ai/sdk";
import { aiResponseLanguageInstruction } from "@/i18n/ai-language";
import { trackEvent } from "@/lib/analytics";
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from "@/lib/apex/_shared/billing-guard";
import {
  APEX_LIMITS,
  getMessageQuota,
  currentWeekStart,
  type ApexTier,
} from "@/lib/apex/limits";
import { buildApexSystemPrompt } from "@/lib/apex/system-prompt";
import { APEX_TOOLS } from "@/lib/apex/tools";
import { saveFact, recallFacts, forgetFact, summarizeFactsForPrompt } from "@/lib/apex/memory";
import { buscarTutorialCore } from "@/lib/apex/_shared/buscar-tutorial";
import type { Tier } from "@/lib/plans/policy";
import { getBalanceWithClient } from "@/lib/tokens/balance";
import { TOKEN_COSTS } from "@/lib/tokens/catalog";
import { verifySignedIntegration } from "@/lib/security/signed-integration";
import { detectClinicalRedFlag } from "@/lib/clinical/safety";
import { compactApexHistory } from "@/lib/apex/request-optimization";

// Called by n8n with the patient's phone + incoming WhatsApp message.
// Returns the Nutri agent's response.
// Also used by the in-app /suporte chat (with patient_id directly).

interface RequestBody {
  // Identify patient by phone (WhatsApp flow) or patient_id (app flow)
  phone?: string;
  patient_id?: string;
  message: string;
  stream?: boolean;
}

type Action =
  | { kind: "meal_swap_options"; meal_id: string; options: unknown[] }
  | { kind: "exercise_swap_options"; exercise_id: string; options: unknown[] }
  | {
      kind: "regenerate_started";
      kind_inner: "nutrition" | "workout" | "both";
    }
  | {
      kind: "regenerate_blocked";
      days_remaining: number;
      kind_inner: "nutrition" | "workout" | "both";
    }
  | { kind: "upgrade_cta"; feature: "meal_swap" | "exercise_swap" | "regenerate" }
  | { kind: "fact_saved"; key: string; value: string }
  | { kind: "fact_forgotten"; key: string; value?: string }
  | {
      kind: "tutorial_found";
      tutorial_slug: string;
      chapter_slug?: string;
      deep_link: string;
      title: string;
      duration_sec: number;
      preview_thumbnail?: string | null;
    }
  | { kind: "tutorial_not_found"; query: string }
  | { kind: "clinical_escalation"; category: "acute_medical_emergency" | "self_harm_emergency" };

type SwapOption = {
  name: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  meta?: string;
  sets?: number;
  reps?: string;
  rest_seconds?: number;
};

type MealFood = {
  kcal?: number;
  p?: number;
  c?: number;
  f?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
};

type MealOptionJson = {
  name?: string;
  foods?: MealFood[];
};

type MacroSummary = {
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

function positiveNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function compactReason(reason: string): string {
  return reason.trim().replace(/\s+/g, " ").slice(0, 90);
}

function summarizeMealFoodsJson(foodsJson: unknown): MacroSummary {
  const payload = foodsJson && typeof foodsJson === "object" ? foodsJson as { options?: MealOptionJson[] } : null;
  const option = Array.isArray(payload?.options) ? payload.options[0] : null;
  const foods = Array.isArray(option?.foods) ? option.foods : [];

  const totals = foods.reduce<MacroSummary>(
    (acc, food) => ({
      kcal: acc.kcal + positiveNumber(food.kcal),
      protein_g: acc.protein_g + positiveNumber(food.p, positiveNumber(food.protein_g)),
      carbs_g: acc.carbs_g + positiveNumber(food.c, positiveNumber(food.carbs_g)),
      fat_g: acc.fat_g + positiveNumber(food.f, positiveNumber(food.fat_g)),
    }),
    { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
  );

  if (totals.kcal > 0) {
    return {
      kcal: Math.round(totals.kcal),
      protein_g: Math.round(totals.protein_g),
      carbs_g: Math.round(totals.carbs_g),
      fat_g: Math.round(totals.fat_g),
    };
  }

  return { kcal: 450, protein_g: 32, carbs_g: 48, fat_g: 14 };
}

function mealNamesForSlot(mealType?: string | null): string[] {
  const key = (mealType ?? "").toLowerCase();
  if (key.includes("cafe") || key.includes("manh") || key.includes("breakfast")) {
    return [
      "Omelete proteico com fruta",
      "Iogurte proteico com aveia",
      "Tapioca com ovos e salada",
    ];
  }
  if (key.includes("lanche") || key.includes("snack")) {
    return [
      "Shake proteico com banana",
      "Sanduiche integral proteico",
      "Iogurte com fruta e castanhas",
    ];
  }
  if (key.includes("jantar") || key.includes("dinner")) {
    return [
      "Peixe com batata e legumes",
      "Frango grelhado com arroz e salada",
      "Tofu ou ovos com legumes e quinoa",
    ];
  }
  return [
    "Frango, arroz e legumes",
    "Patinho moido, batata e salada",
    "Ovos ou tofu, quinoa e vegetais",
  ];
}

async function buildMealSwapOptions(
  supabase: ReturnType<typeof createClient> extends Promise<infer T> ? T : never,
  mealId: string,
  reason: string,
): Promise<SwapOption[]> {
  const { data } = await supabase
    .from("nutrition_plan_meals")
    .select("meal_type, foods_json")
    .eq("id", mealId)
    .maybeSingle();

  const base = summarizeMealFoodsJson((data as { foods_json?: unknown } | null)?.foods_json);
  const names = mealNamesForSlot((data as { meal_type?: string | null } | null)?.meal_type);
  const multipliers = [1, 0.96, 1.04];
  const reasonText = compactReason(reason);

  return names.map((name, index) => ({
    name,
    kcal: Math.round(base.kcal * multipliers[index]),
    protein_g: Math.max(1, Math.round(base.protein_g * multipliers[index])),
    carbs_g: Math.max(1, Math.round(base.carbs_g * multipliers[index])),
    fat_g: Math.max(1, Math.round(base.fat_g * multipliers[index])),
    meta: reasonText ? `Ajustada ao pedido: ${reasonText}` : "Equivalente em macros ao plano atual.",
  }));
}

function exerciseNamesForContext(name?: string | null, reason?: string): string[] {
  const text = `${name ?? ""} ${reason ?? ""}`.toLowerCase();
  if (text.includes("joelho") || text.includes("knee")) {
    return ["Leg press com amplitude controlada", "Cadeira extensora leve", "Step-up baixo assistido"];
  }
  if (text.includes("ombro") || text.includes("shoulder")) {
    return ["Maquina chest press neutra", "Flexao inclinada", "Supino com halteres pegada neutra"];
  }
  if (text.includes("supino") || text.includes("peito") || text.includes("chest") || text.includes("crossover")) {
    return ["Supino com halteres", "Chest press maquina", "Flexao inclinada controlada"];
  }
  if (text.includes("costas") || text.includes("remada") || text.includes("puxada") || text.includes("back")) {
    return ["Remada baixa neutra", "Puxada frente na polia", "Remada unilateral com halter"];
  }
  if (text.includes("agach") || text.includes("quadr") || text.includes("perna") || text.includes("leg")) {
    return ["Leg press 45", "Hack squat guiado", "Agachamento goblet"];
  }
  if (text.includes("biceps") || text.includes("rosca")) {
    return ["Rosca alternada com halteres", "Rosca Scott maquina", "Rosca na polia baixa"];
  }
  if (text.includes("triceps")) {
    return ["Triceps corda na polia", "Triceps testa com halteres", "Mergulho assistido"];
  }
  return ["Alternativa em maquina guiada", "Alternativa com halteres", "Alternativa na polia"];
}

async function buildExerciseSwapOptions(
  supabase: ReturnType<typeof createClient> extends Promise<infer T> ? T : never,
  exerciseId: string,
  reason: string,
): Promise<SwapOption[]> {
  const { data } = await supabase
    .from("workout_plan_exercises")
    .select("name, sets, reps, rest_seconds")
    .eq("id", exerciseId)
    .maybeSingle();

  const row = data as { name?: string | null; sets?: number | null; reps?: string | null; rest_seconds?: number | null } | null;
  const names = exerciseNamesForContext(row?.name, reason);
  const reasonText = compactReason(reason);

  return names.map((name) => ({
    name,
    kcal: 0,
    protein_g: 0,
    carbs_g: 0,
    fat_g: 0,
    sets: row?.sets ?? 3,
    reps: row?.reps ?? "10-12",
    rest_seconds: row?.rest_seconds ?? 60,
    meta: reasonText
      ? `Mantem o estimulo principal e ajusta: ${reasonText}`
      : "Mantem grupo muscular e nivel de dificuldade aproximados.",
  }));
}

async function processToolUseBlocks(
  content: Anthropic.ContentBlock[],
  request: NextRequest,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  patientId: string,
): Promise<{ textContent: string; actions: Action[] }> {
  const actions: Action[] = [];
  let textContent = "";

  for (const block of content) {
    if (block.type === "text") {
      textContent += block.text;
    } else if (block.type === "tool_use") {
      if (block.name === "block_with_upgrade_cta") {
        const input = block.input as {
          feature: "meal_swap" | "exercise_swap" | "regenerate";
        };
        actions.push({ kind: "upgrade_cta", feature: input.feature });
      } else if (block.name === "propose_meal_swap") {
        const input = block.input as { meal_id: string; reason: string };
        const options = await buildMealSwapOptions(supabase, input.meal_id, input.reason);
        actions.push({
          kind: "meal_swap_options",
          meal_id: input.meal_id,
          options,
        });
      } else if (block.name === "propose_exercise_swap") {
        const input = block.input as {
          exercise_id: string;
          reason: string;
        };
        const options = await buildExerciseSwapOptions(supabase, input.exercise_id, input.reason);
        actions.push({
          kind: "exercise_swap_options",
          exercise_id: input.exercise_id,
          options,
        });
      } else if (block.name === "save_fact") {
        const input = block.input as { key: string; value: string; confidence?: number };
        await saveFact(supabase, {
          patient_id: patientId,
          key: input.key,
          value: input.value,
          source: "user_chat",
          confidence: input.confidence ?? 80,
        });
        actions.push({ kind: "fact_saved", key: input.key, value: input.value });
      } else if (block.name === "buscar_tutorial") {
        const input = block.input as { query: string; current_route?: string };
        const found = await buscarTutorialCore({
          supabase,
          query: input.query,
          currentRoute: input.current_route ?? null,
          audience: "patient",
        });
        if (found.found) {
          actions.push({
            kind: "tutorial_found",
            tutorial_slug: found.tutorial_slug,
            chapter_slug: found.chapter_slug,
            deep_link: found.deep_link,
            title: found.title,
            duration_sec: found.duration_sec,
            preview_thumbnail: found.preview_thumbnail,
          });
        } else {
          actions.push({ kind: "tutorial_not_found", query: input.query });
        }
      } else if (block.name === "forget_fact") {
        const input = block.input as { key: string; value?: string };
        await forgetFact(supabase, patientId, input.key, input.value);
        actions.push({ kind: "fact_forgotten", key: input.key, value: input.value });
      } else if (block.name === "regenerate_plan") {
        const input = block.input as {
          kind: "nutrition" | "workout" | "both";
        };
        // Chama /api/plan/regenerate internamente, encaminhando cookies de sessão
        try {
          const regenResp = await fetch(
            `${request.nextUrl.origin}/api/plan/regenerate`,
            {
              method: "POST",
              headers: {
                cookie: request.headers.get("cookie") ?? "",
                "content-type": "application/json",
              },
              body: JSON.stringify({ kind: input.kind }),
            },
          );
          const regenData = await regenResp.json();
          if (regenResp.status === 429) {
            actions.push({
              kind: "regenerate_blocked",
              days_remaining: regenData.days_remaining ?? 0,
              kind_inner: input.kind,
            });
          } else {
            actions.push({
              kind: "regenerate_started",
              kind_inner: input.kind,
            });
          }
        } catch (err) {
          console.error("[nutri] regenerate_plan internal call failed", err);
          // Fall back to blocked so the UI doesn't hang
          actions.push({
            kind: "regenerate_blocked",
            days_remaining: 0,
            kind_inner: input.kind,
          });
        }
      }
    }
  }

  return { textContent, actions };
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  let body: RequestBody;
  try {
    body = JSON.parse(rawBody) as RequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.message) {
    return NextResponse.json({ error: "Missing message" }, { status: 400 });
  }

  type SupabaseClient = Awaited<ReturnType<typeof createClient>>;
  let supabase: SupabaseClient;
  let patientId: string | undefined;

  if (body.phone) {
    if (body.stream) {
      return NextResponse.json({ error: "Streaming is not available for integrations" }, { status: 400 });
    }
    const integrationAuth = verifySignedIntegration({
      headers: request.headers,
      rawBody,
      secret: process.env.NUTRI_INTEGRATION_SECRET ?? process.env.WHATSAPP_WEBHOOK_SECRET,
    });
    if (!integrationAuth.ok) {
      const status = integrationAuth.reason === "not_configured" ? 503 : 401;
      console.warn("[nutri] rejected integration request", { reason: integrationAuth.reason });
      return NextResponse.json({ error: "Unauthorized integration" }, { status });
    }
    supabase = createAdminClient();
  } else {
    supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

    const { data: ownPatient } = await supabase
      .from("patients")
      .select("id")
      .eq("profile_id", profile.id)
      .maybeSingle();
    if (!ownPatient) return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    if (body.patient_id && body.patient_id !== ownPatient.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    patientId = ownPatient.id;
  }

  if (!patientId && body.phone) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("phone", body.phone)
      .single();

    if (!profile) {
      return NextResponse.json(
        { error: "Patient not found" },
        { status: 404 },
      );
    }

    const { data: patient } = await supabase
      .from("patients")
      .select("id")
      .eq("profile_id", profile.id)
      .single();

    patientId = patient?.id;
  }

  if (!patientId) {
    return NextResponse.json(
      { error: "Cannot identify patient" },
      { status: 400 },
    );
  }

  // Rate limit por tier — quota SEMANAL (rolling Mon-Sun, TZ America/Sao_Paulo).
  const weekStart = currentWeekStart();
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "America/Sao_Paulo",
  });

  const [tierResult, weekResult, existingUsageResult] = await Promise.all([
    supabase
      .from("patients")
      .select("subscription_tier")
      .eq("id", patientId)
      .maybeSingle(),
    supabase
      .from("nutri_chat_usage")
      .select("message_count")
      .eq("patient_id", patientId)
      .gte("date", weekStart),
    supabase
      .from("nutri_chat_usage")
      .select("message_count")
      .eq("patient_id", patientId)
      .eq("date", today)
      .maybeSingle(),
  ]);

  const tier = (tierResult.data?.subscription_tier ?? "free") as ApexTier;
  const limits = APEX_LIMITS[tier];
  const weeklyCount = (weekResult.data ?? []).reduce(
    (acc: number, r: { message_count: number | null }) =>
      acc + (r.message_count ?? 0),
    0,
  );
  const quota = getMessageQuota(tier);

  if (weeklyCount >= quota) {
    await trackEvent(
      supabase,
      { name: "nutri_chat_rate_limited", props: { tier, limit: quota } },
      { patient_id: patientId },
    );
    const upgradeHint =
      tier === "free"
        ? "Conheca o Pro para 30 msg/sem."
        : tier === "pro"
          ? "Voce ja usou todas as msg da semana. Conheca o Master para falar com especialista humano."
          : "Voce ja usou todas as msg da semana. Use 'Falar com especialista' para casos complexos.";

    // Para o app (não-WhatsApp), incluir spend_option pra dar opção ao paciente
    // de gastar tokens em vez de só mostrar paywall. Sem isso o cliente não
    // tem como descobrir o custo + saldo de forma sincronizada.
    let spendOption: { feature: "nutri_msg"; cost: number; balance: number } | null =
      null;
    if (!body.phone) {
      const { balance } = await getBalanceWithClient(supabase, patientId);
      spendOption = {
        feature: "nutri_msg",
        cost: TOKEN_COSTS.nutri_msg,
        balance,
      };
    }

    return NextResponse.json(
      {
        error: "weekly_limit",
        message: `Voce atingiu o limite de ${quota} mensagens nesta semana. ${upgradeHint}`,
        ...(spendOption ? { spend_option: spendOption } : {}),
      },
      { status: 429 },
    );
  }

  // O cliente nunca declara sozinho que gastou tokens para contornar a quota.
  const existingRow = existingUsageResult.data;
  const usageWrite = existingRow
    ? supabase
      .from("nutri_chat_usage")
      .update({ message_count: (existingRow.message_count ?? 0) + 1 })
      .eq("patient_id", patientId)
      .eq("date", today)
    : supabase.from("nutri_chat_usage").insert({
        patient_id: patientId,
        date: today,
        message_count: 1,
      });

  // Fetch patient context in parallel — now includes subscription_tier,
  // current_weight_kg and plan existence for the dynamic system prompt.
  const todayDow = new Date().getDay(); // 0=dom, 1=seg, ..., 6=sáb
  const [patientResult, checkinsResult, planResult, wkPlanResult, historyResult, memoryFacts] =
    await Promise.all([
      supabase
        .from("patients")
        .select(
          `goal, observations, current_weight_kg, profiles!patients_profile_id_fkey (name, locale)`,
        )
        .eq("id", patientId)
        .single(),

      supabase
        .from("daily_checkins")
        .select("date, weight_kg, sleep_hours, trained, mood")
        .eq("patient_id", patientId)
        .order("date", { ascending: false })
        .limit(7),

      supabase
        .from("nutrition_plans")
        .select(
          `title, valid_from, nutrition_plan_meals (meal_type, time, foods_json, sort_order)`,
        )
        .eq("patient_id", patientId)
        .lte("valid_from", new Date().toISOString().split("T")[0])
        .or(
          `valid_until.is.null,valid_until.gte.${new Date().toISOString().split("T")[0]}`,
        )
        .order("valid_from", { ascending: false })
        .limit(1)
        .single(),

      supabase
        .from("workout_plans")
        .select(
          `id, title, day_of_week, workout_plan_exercises (name, sets, reps, sort_order)`,
        )
        .eq("patient_id", patientId)
        .or(`day_of_week.is.null,day_of_week.eq.${todayDow}`)
        .order("created_at", { ascending: false })
        .limit(3),

      supabase
        .from("chat_histories")
        .select("role, content, created_at")
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false })
        .limit(16),

      // T15a: long-term memory do paciente — fatos persistentes
      // (alergias, lesões, preferências) que reduzem repetição em futuras conversas.
      recallFacts(supabase, patientId, { limit: 30 }),
      usageWrite,
    ]);

  const patient = patientResult.data;
  const checkins = checkinsResult.data ?? [];
  const plan = planResult.data;
  const wkPlans = wkPlanResult.data ?? [];
  const wkPlan = wkPlans[0] ?? null;
  const history = compactApexHistory((historyResult.data ?? []).reverse());

  // Build context block (legacy — still appended to the first user message for
  // continuity with n8n / WhatsApp flows that don't inject it separately)
  const profileData = Array.isArray(patient?.profiles)
    ? patient?.profiles[0]
    : patient?.profiles;
  const patientName = profileData?.name ?? "Paciente";
  const latestWeight =
    patient?.current_weight_kg ??
    checkins.find((c) => c.weight_kg != null)?.weight_kg;

  // Refeições do plano ativo (até 6 principais — café, almoço, lanche, jantar etc)
  type Food = { name?: string; quantity?: string | number; kcal?: number };
  type MealRow = {
    meal_type: string;
    time: string | null;
    foods_json: unknown;
    sort_order: number;
  };
  const meals = ((plan?.nutrition_plan_meals ?? []) as MealRow[])
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const mealsBlock = meals.length
    ? meals
        .slice(0, 6)
        .map((m) => {
          const foodsRaw = Array.isArray(m.foods_json) ? (m.foods_json as Food[]) : [];
          const foods = foodsRaw
            .map((f) => {
              const q = f.quantity ? ` ${f.quantity}` : "";
              const k = f.kcal ? ` (${f.kcal}kcal)` : "";
              return `${f.name ?? ""}${q}${k}`.trim();
            })
            .filter(Boolean)
            .join(", ");
          return `- ${m.meal_type}${m.time ? ` (${m.time})` : ""}: ${foods || "sem itens registrados"}`;
        })
        .join("\n")
    : null;

  // Treino do dia (filtrado por day_of_week na query)
  type ExRow = { name: string; sets: number | null; reps: string | number | null; sort_order: number };
  const todayWorkout = wkPlan as
    | {
        title: string | null;
        day_of_week: number | null;
        workout_plan_exercises: ExRow[];
      }
    | null;
  const workoutBlock = todayWorkout
    ? `Treino de hoje: "${todayWorkout.title ?? "Sessão"}".\n` +
      (todayWorkout.workout_plan_exercises ?? [])
        .slice()
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .map((e) => `- ${e.name}: ${e.sets ?? 0}x${e.reps ?? "-"}`)
        .join("\n")
    : "Sem treino programado para hoje.";

  const memorySummary = summarizeFactsForPrompt(memoryFacts ?? []);

  const contextBlock = [
    `Paciente: ${patientName}`,
    patient?.goal ? `Objetivo: ${patient.goal}` : null,
    latestWeight ? `Último peso registrado: ${latestWeight} kg` : null,
    memorySummary ? `Fatos persistentes do paciente:\n${memorySummary}` : null,
    plan
      ? `Plano nutricional ativo: "${plan.title}" (desde ${new Date(plan.valid_from).toLocaleDateString("pt-BR")})`
      : "Sem plano nutricional ativo no momento.",
    mealsBlock ? `Refeições programadas:\n${mealsBlock}` : null,
    workoutBlock,
    checkins.length > 0
      ? `Últimos check-ins: ${checkins
          .slice(0, 5)
          .map(
            (c) =>
              `${c.date}: ${c.weight_kg != null ? `${c.weight_kg}kg` : ""}${c.trained ? " treinou" : ""}${c.mood != null ? ` humor ${c.mood}/5` : ""}`,
          )
          .join(" | ")}`
      : "Sem check-ins recentes.",
  ]
    .filter(Boolean)
    .join("\n");

  // Dynamic system prompt from buildApexSystemPrompt (replaces static SYSTEM_PROMPT)
  const dynamicPrompt = buildApexSystemPrompt(tier as Tier, {
    goal: patient?.goal ?? null,
    currentWeight: latestWeight ?? null,
    hasNutritionPlan: !!plan,
    hasWorkoutPlan: !!wkPlan,
  });

  // Append style hint from limits (same as before)
  const patientLocale = (profileData as { locale?: string } | null)?.locale;
  const triage = detectClinicalRedFlag(body.message, patientLocale);
  if (triage) {
    const triageActions: Action[] = [{ kind: "clinical_escalation", category: triage.category }];
    await supabase.from("chat_histories").insert([
      { patient_id: patientId, role: "user", content: body.message },
      { patient_id: patientId, role: "assistant", content: triage.response },
    ]);
    await trackEvent(
      supabase,
      { name: "clinical_red_flag_intercepted", props: { category: triage.category } },
      { patient_id: patientId },
    );

    if (body.stream) {
      const events = [
        `data: ${JSON.stringify({ delta: triage.response })}\n\n`,
        `data: ${JSON.stringify({ actions: triageActions })}\n\n`,
        `data: ${JSON.stringify({ done: true })}\n\n`,
      ].join("");
      return new Response(events, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "X-Accel-Buffering": "no",
        },
      });
    }

    return NextResponse.json({ response: triage.response, actions: triageActions });
  }
  const systemPrompt = `${dynamicPrompt}\n\n[LIMITES DESTE USUARIO]\n${limits.styleHint}${aiResponseLanguageInstruction(patientLocale)}`;

  // Build message history for Claude
  const claudeMessages: Anthropic.MessageParam[] = [
    {
      role: "user",
      content: `[CONTEXTO DO PACIENTE]\n${contextBlock}\n\n[INÍCIO DA CONVERSA]`,
    },
    {
      role: "assistant",
      content: "Entendido. Estou pronto para atender.",
    },
    // Previous conversation
    ...history.map((h) => ({
      role: h.role as "user" | "assistant",
      content: h.content,
    })),
    // Current message
    {
      role: "user" as const,
      content: body.message,
    },
  ];

  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const claudeModel =
    limits.model === "sonnet" ? "claude-sonnet-4-6" : "claude-haiku-4-5";

  // -------------------------------------------------------------------------
  // Streaming path (Strategy A):
  //   - Stream text deltas as SSE { delta } events (existing behaviour)
  //   - After streaming completes, if stop_reason === 'tool_use', process
  //     tool_use blocks from the final message and send { actions } SSE event
  //   - Always send { done: true } as the last SSE event
  // -------------------------------------------------------------------------
  // Prompt caching ephemeral (5min TTL) — reusa system+tools entre requests
  // sucessivas da mesma sessão, reduzindo custo em ~90% em cache hits.
  // Doc: https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching
  const cachedSystem: Anthropic.Messages.TextBlockParam[] = [
    { type: "text", text: systemPrompt, cache_control: { type: "ephemeral" } },
  ];

  if (body.stream) {
    if (isBreakerOpen()) {
      return new Response(
        `data: ${JSON.stringify({ error: "ai_unavailable", detail: "Apex temporariamente indisponível." })}\n\n`,
        {
          status: 503,
          headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
        },
      );
    }
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        let full = "";
        let actions: Action[] = [];

        try {
          const anthropicStream = anthropic.messages.stream({
            model: claudeModel,
            max_tokens: limits.maxTokens,
            temperature: 0.5,
            system: cachedSystem,
            tools: APEX_TOOLS,
            messages: claudeMessages,
          });

          // Stream text deltas to the client as they arrive
          for await (const event of anthropicStream) {
            if (
              event.type === "content_block_delta" &&
              event.delta.type === "text_delta"
            ) {
              const delta = event.delta.text;
              full += delta;
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({ delta })}\n\n`,
                ),
              );
            }
          }

          // Retrieve the fully assembled message (includes tool_use blocks)
          const finalMessage = await anthropicStream.finalMessage();

          if (finalMessage.stop_reason === "tool_use") {
            const result = await processToolUseBlocks(
              finalMessage.content,
              request,
              supabase,
              patientId,
            );
            // If model produced text before the tool call, it's already been
            // streamed above via deltas. Capture any remaining text.
            if (result.textContent && !full) {
              full = result.textContent;
            }
            actions = result.actions;
          }

          // Send actions event (empty array if none — client can ignore it)
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ actions })}\n\n`,
            ),
          );

          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ done: true })}\n\n`,
            ),
          );
          controller.close();
        } catch (err) {
          if (isAnthropicBillingError(err)) {
            openBreaker();
            console.warn("[nutri/stream] Anthropic billing error — breaker opened", err);
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ error: "ai_unavailable" })}\n\n`,
              ),
            );
            controller.close();
            return;
          }
          console.error("[nutri] Claude stream error", err);
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ error: "AI unavailable" })}\n\n`,
            ),
          );
          controller.close();
          return;
        }

        // Persist only the final text reply (tool actions are handled
        // server-side; the client gets structured actions, not raw text)
        const assistantText = full || "(ação executada)";
        await supabase.from("chat_histories").insert([
          { patient_id: patientId, role: "user", content: body.message },
          { patient_id: patientId, role: "assistant", content: assistantText },
        ]);

        // Trigger achievement check AFTER persist
        try {
          const { checkAchievements } = await import('@/lib/achievements/check');
          await checkAchievements(supabase, patientId, ['coach']);
        } catch (err) {
          console.error('[achievements] coach trigger falhou', err);
        }

        // Apex IA Onda 3 — auto-extract de memórias (fire-and-forget) no SSE path.
        // Mesmo trigger do path non-stream: >= 4 mensagens + assigned_doctor_id.
        if (claudeMessages.length + 1 >= 4) {
          const fullConversation: { role: "user" | "assistant"; content: string }[] = [
            ...claudeMessages.map((m) => ({
              role: m.role as "user" | "assistant",
              content: typeof m.content === "string" ? m.content : "",
            })).filter((m) => m.content),
            { role: "assistant", content: assistantText },
          ];
          Promise.resolve().then(async () => {
            try {
              const [{ extractMemoriesFromConversation }, { persistExtractedMemories }] = await Promise.all([
                import("@/lib/apex/memory/auto-extractor"),
                import("@/lib/apex/memory/persist-extracted"),
              ]);
              const extract = await extractMemoriesFromConversation(fullConversation);
              if (!extract.ok || extract.memories.length === 0) return;
              const { data: patientRow } = await supabase
                .from("patients")
                .select("assigned_doctor_id")
                .eq("id", patientId)
                .maybeSingle();
              const doctorId = (patientRow as { assigned_doctor_id?: string | null } | null)?.assigned_doctor_id;
              if (!doctorId) return;
              await persistExtractedMemories({
                supabase,
                patientId,
                doctorId,
                memories: extract.memories,
                model: extract.model,
              });
            } catch (err) {
              console.warn("[apex/memory] auto-extract (SSE path) failed", err);
            }
          });
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  }

  // -------------------------------------------------------------------------
  // Non-streaming path (n8n / WhatsApp):
  //   Returns JSON { response, actions }
  // -------------------------------------------------------------------------
  let assistantReply: string;
  let actions: Action[] = [];

  if (isBreakerOpen()) {
    return NextResponse.json({ error: "ai_unavailable", detail: "Apex temporariamente indisponível." }, { status: 503 });
  }

  try {
    const response = await anthropic.messages.create({
      model: claudeModel,
      max_tokens: limits.maxTokens,
      temperature: 0.5,
      system: cachedSystem,
      tools: APEX_TOOLS,
      messages: claudeMessages,
    });

    if (response.stop_reason === "tool_use") {
      const result = await processToolUseBlocks(response.content, request, supabase, patientId);
      assistantReply = result.textContent || "(ação executada)";
      actions = result.actions;
    } else {
      assistantReply =
        response.content[0]?.type === "text" ? response.content[0].text : "";
    }
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      console.warn("[nutri] Anthropic billing error — breaker opened", err);
      return NextResponse.json({ error: "ai_unavailable" }, { status: 503 });
    }
    console.error("[nutri] Claude API error", err);
    return NextResponse.json({ error: "AI unavailable" }, { status: 503 });
  }

  await supabase.from("chat_histories").insert([
    { patient_id: patientId, role: "user", content: body.message },
    {
      patient_id: patientId,
      role: "assistant",
      content: assistantReply,
    },
  ]);

  // Trigger achievement check AFTER persist
  try {
    const { checkAchievements } = await import('@/lib/achievements/check');
    await checkAchievements(supabase, patientId, ['coach']);
  } catch (err) {
    console.error('[achievements] coach trigger falhou', err);
  }

  // Apex IA Onda 3 — auto-extract de memórias (fire-and-forget).
  // Dispara apenas com >= 4 mensagens (suficiente pra extrair algo significativo).
  // Não bloqueia resposta. Erros silenciados.
  if (claudeMessages.length + 1 >= 4) {
    const fullConversation: { role: "user" | "assistant"; content: string }[] = [
      ...claudeMessages.map((m) => ({
        role: m.role as "user" | "assistant",
        content: typeof m.content === "string" ? m.content : "",
      })).filter((m) => m.content),
      { role: "assistant", content: assistantReply },
    ];
    Promise.resolve().then(async () => {
      try {
        const [{ extractMemoriesFromConversation }, { persistExtractedMemories }] = await Promise.all([
          import("@/lib/apex/memory/auto-extractor"),
          import("@/lib/apex/memory/persist-extracted"),
        ]);
        const extract = await extractMemoriesFromConversation(fullConversation);
        if (!extract.ok || extract.memories.length === 0) return;
        // Resolve assigned_doctor_id pra atribuir memory ao doctor responsável
        const { data: patientRow } = await supabase
          .from("patients")
          .select("assigned_doctor_id")
          .eq("id", patientId)
          .maybeSingle();
        const doctorId = (patientRow as { assigned_doctor_id?: string | null } | null)?.assigned_doctor_id;
        if (!doctorId) return;
        await persistExtractedMemories({
          supabase,
          patientId,
          doctorId,
          memories: extract.memories,
          model: extract.model,
        });
      } catch (err) {
        console.warn("[apex/memory] auto-extract failed", err);
      }
    });
  }

  return NextResponse.json({ response: assistantReply, actions });
}
