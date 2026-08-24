import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

// ---------------------------------------------------------------------------
// Pure data builders (no DB dependency — fully testable)
// ---------------------------------------------------------------------------

export interface StarterWorkoutDay {
  label: "A" | "B" | "C";
  name: string;
  exercises: Array<{ name: string; sets: number; reps: string; rest_sec: number }>;
}

export interface StarterWorkoutPlan {
  patient_id: string;
  created_by: string;
  title: string;
  description: string;
  days: StarterWorkoutDay[];
}

export interface StarterMeal {
  meal_type: "breakfast" | "morning_snack" | "lunch" | "afternoon_snack" | "dinner";
  time: string;
  description: string;
}

export interface StarterNutritionPlan {
  patient_id: string;
  created_by: string;
  title: string;
  meals: StarterMeal[];
}

export function buildStarterWorkoutPlan(patientId: string, createdBy: string): StarterWorkoutPlan {
  return {
    patient_id: patientId,
    created_by: createdBy,
    title: "Treino Iniciante 3x semana — Full Body",
    description:
      "Programa inicial pra membros novos. 3 treinos alternados (A/B/C), foco em movimentos compostos. Seu personal pode ajustar.",
    days: [
      {
        label: "A",
        name: "Inferiores + Core",
        exercises: [
          { name: "Agachamento livre", sets: 3, reps: "10-12", rest_sec: 90 },
          { name: "Leg press 45°", sets: 3, reps: "12-15", rest_sec: 90 },
          { name: "Stiff", sets: 3, reps: "10-12", rest_sec: 90 },
          { name: "Cadeira flexora", sets: 3, reps: "12-15", rest_sec: 60 },
          { name: "Abdominal supra", sets: 3, reps: "15-20", rest_sec: 45 },
          { name: "Prancha", sets: 3, reps: "30s", rest_sec: 45 },
        ],
      },
      {
        label: "B",
        name: "Peito + Tríceps",
        exercises: [
          { name: "Supino reto barra", sets: 3, reps: "8-10", rest_sec: 120 },
          { name: "Supino inclinado halteres", sets: 3, reps: "10-12", rest_sec: 90 },
          { name: "Crossover polia", sets: 3, reps: "12-15", rest_sec: 60 },
          { name: "Tríceps pulley", sets: 3, reps: "12-15", rest_sec: 60 },
          { name: "Tríceps francês", sets: 3, reps: "10-12", rest_sec: 60 },
        ],
      },
      {
        label: "C",
        name: "Costas + Bíceps",
        exercises: [
          { name: "Puxada frente", sets: 3, reps: "10-12", rest_sec: 90 },
          { name: "Remada baixa", sets: 3, reps: "10-12", rest_sec: 90 },
          { name: "Remada curvada halteres", sets: 3, reps: "10-12", rest_sec: 90 },
          { name: "Rosca direta barra", sets: 3, reps: "10-12", rest_sec: 60 },
          { name: "Rosca alternada", sets: 3, reps: "10-12", rest_sec: 60 },
        ],
      },
    ],
  };
}

export function buildStarterNutritionPlan(patientId: string, createdBy: string): StarterNutritionPlan {
  return {
    patient_id: patientId,
    created_by: createdBy,
    title: "Plano Alimentar Básico — Manutenção",
    meals: [
      {
        meal_type: "breakfast",
        time: "07:00",
        description: "2 ovos + 1 fatia de pão integral + 1 fruta + café preto sem açúcar",
      },
      {
        meal_type: "morning_snack",
        time: "10:00",
        description: "1 iogurte natural + 1 colher de aveia + 1 fruta",
      },
      {
        meal_type: "lunch",
        time: "12:30",
        description: "Proteína (150g) + arroz integral (4 col.) + feijão (4 col.) + salada à vontade",
      },
      {
        meal_type: "afternoon_snack",
        time: "16:00",
        description: "1 shake de whey OU 1 sanduíche integral com peito de peru",
      },
      {
        meal_type: "dinner",
        time: "19:30",
        description: "Proteína (150g) + batata doce/inhame (200g) + legumes refogados",
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// DB persistence helper
// ---------------------------------------------------------------------------

/**
 * Persiste plano de treino + plano nutricional starter pro membro recém-criado.
 * Tolerante a falhas — log + continua se uma das inserções der erro
 * (pra não bloquear todo o batch CSV).
 *
 * createdBy DEVE ser o profile.id do dono/admin da academia (profiles.id).
 * workout_plans.created_by → profiles.id (FK confirmado no schema).
 * nutrition_plans.doctor_id → profiles.id (campo confirmado — não "created_by").
 */
export async function seedStarterPlans(
  supabase: SupabaseClient<Database>,
  patientId: string,
  createdBy: string,
): Promise<void> {
  const workout = buildStarterWorkoutPlan(patientId, createdBy);
  const nutrition = buildStarterNutritionPlan(patientId, createdBy);

  // workout_plans Insert: { patient_id, created_by (optional), title, description (optional), source (optional, default 'template_cached') }
  const { error: wpErr } = await supabase
    .from("workout_plans")
    .insert({
      patient_id: patientId,
      created_by: createdBy,
      title: workout.title,
      description: workout.description,
      source: "template_cached",
    } satisfies Database["public"]["Tables"]["workout_plans"]["Insert"]);

  if (wpErr) {
    console.warn("[seedStarterPlans] workout_plan insert failed:", wpErr.message);
  }

  // nutrition_plans Insert: { patient_id, doctor_id (optional), title, valid_from (required), source (optional) }
  const { data: np, error: npErr } = await supabase
    .from("nutrition_plans")
    .insert({
      patient_id: patientId,
      doctor_id: createdBy,
      title: nutrition.title,
      valid_from: new Date().toISOString().slice(0, 10),
      source: "template_cached",
    } satisfies Database["public"]["Tables"]["nutrition_plans"]["Insert"])
    .select("id")
    .single();

  if (npErr) {
    console.warn("[seedStarterPlans] nutrition_plan insert failed:", npErr.message);
    return;
  }
  if (!np) return;

  // nutrition_plan_meals Insert: { plan_id, meal_type, time (optional), foods_json (optional Json) }
  for (const [idx, meal] of nutrition.meals.entries()) {
    const { error: mErr } = await supabase
      .from("nutrition_plan_meals")
      .insert({
        plan_id: np.id,
        meal_type: meal.meal_type,
        time: meal.time,
        foods_json: { description: meal.description },
        sort_order: idx,
      } satisfies Database["public"]["Tables"]["nutrition_plan_meals"]["Insert"]);

    if (mErr) console.warn("[seedStarterPlans] meal insert failed:", mErr.message);
  }
}
