import { createClient } from "@/lib/supabase/server";
import { getTodayCompletions } from "@/lib/completions/queries";
import { NutritionPlanView } from "@/components/patient/nutrition-plan-view";
import { PrintButton } from "@/components/ui/print-button";
import { DayTypeSwitcher } from "@/components/patient/day-type-switcher";
import { HydrationTracker } from "@/components/patient/hydration-tracker";
import { AlertsBanner } from "@/components/patient/alerts-banner";
import { ShoppingListGrid } from "@/components/patient/shopping-list-grid";
import type { DayType, DayTargets } from "@/components/patient/day-type-switcher";
import type { AlertItem } from "@/components/patient/alerts-banner";
import type { ShoppingCategory } from "@/components/patient/shopping-list-grid";
import type { Tier } from "@/lib/tiers";
import { CatalogShortcut } from "@/components/catalog/CatalogShortcut";
import { TodayFoodLogList } from "@/components/patient/nutricao/today-food-log-list";
import { ContextualTutorialHint } from "@/components/academy/contextual-tutorial-hint";
import { DesktopRail } from "@/components/patient/desktop-rail";
import {
  HydrationRingCard,
  PhotoMealButton,
} from "./_components/rail";
import { SubstitutionRailCard } from "@/app/(patient)/meu-plano/_components/rail";
import { StarterProgramExpired } from "@/components/patient/starter-program-expired";
import { EmptyState } from "@/components/ui/empty-state";
import { EmptyFoods } from "@/components/ui/empty-state-illustrations";
import { appDay } from "@/lib/date/app-day";

export default async function NutricaoPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", user!.id)
    .single();

  const { data: patient } = await supabase
    .from("patients")
    .select("id, subscription_tier")
    .eq("profile_id", profile?.id ?? "")
    .single();

  if (!patient) {
    return (
      <div data-design="2.0" className="max-w-lg mx-auto px-4 pt-10 text-center">
        <EmptyState
          compact
          title="Perfil de paciente não encontrado"
          description="Entre novamente ou fale com a equipe para conectar sua conta ao prontuário correto."
          action={{ label: "Voltar para hoje", href: "/hoje", variant: "secondary" }}
        />
      </div>
    );
  }

  const tier = (patient.subscription_tier ?? "free") as Tier;
  const today = appDay();

  const { data: starterActivation } = await supabase
    .from("starter_plan_activations")
    .select("status,valid_until")
    .eq("patient_id", patient.id)
    .maybeSingle();
  const starterExpired = tier === "free"
    && starterActivation?.status === "ready"
    && starterActivation.valid_until < today;

  const { data: todayCheckin } = await supabase
    .from("daily_checkins")
    .select("water_ml")
    .eq("patient_id", patient.id)
    .eq("date", today)
    .maybeSingle();
  const initialWaterMl = todayCheckin?.water_ml ?? 0;

  const { data: plan } = await supabase
    .from("nutrition_plans")
    .select(`
      id, title, source, valid_from, valid_until, generated_at,
      day_targets_json, alerts_json, shopping_list_json,
      nutrition_plan_meals (
        id, meal_type, time, foods_json, sort_order, observations
      )
    `)
    .eq("patient_id", patient.id)
    .in("source", tier === "free" ? ["ai", "template_cached"] : ["specialist"])
    .lte("valid_from", today)
    .or(`valid_until.is.null,valid_until.gte.${today}`)
    .order("valid_from", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!plan) {
    const isFree = tier === "free";
    return (
      <div data-design="2.0" className="max-w-lg mx-auto px-5 pt-8 pb-40">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-text-primary">Plano Nutricional</h1>
          <p className="text-sm text-text-muted mt-1">Nenhum plano ativo</p>
        </div>
        {starterExpired && <StarterProgramExpired />}
        {!starterExpired && (
          <EmptyState
            illustration={<EmptyFoods />}
            eyebrow={isFree ? "Plano IA" : "Plano do especialista"}
            title={isFree ? "Monte sua primeira estratégia alimentar" : "Seu plano nutricional está em preparação"}
            description={
              isFree
                ? "Complete o quiz rápido para a Apexy gerar um ponto de partida com refeições, metas e macros."
                : "Assim que o especialista publicar o plano, esta tela vira seu painel diário de execução."
            }
            action={isFree ? { label: "Gerar meu plano", href: "/onboarding" } : { label: "Ver meus especialistas", href: "/especialistas", variant: "secondary" }}
            secondaryAction={{ label: "Explorar receitas", href: "/catalogo/receitas" }}
          />
        )}
      </div>
    );
  }

  const source = (plan.source === "template_cached" ? "ai" : plan.source ?? "specialist") as "ai" | "specialist";

  const dayTargets = plan.day_targets_json as Record<DayType, DayTargets> | null;
  const alerts = plan.alerts_json as AlertItem[] | null;
  const shoppingList = plan.shopping_list_json as ShoppingCategory[] | null;

  const { mealIds } = await getTodayCompletions(supabase, patient.id);

  const { data: todayFoodLogs } = await supabase
    .from("food_logs")
    .select("id, logged_at, meal_slot, total_kcal, photo_path")
    .eq("patient_id", patient.id)
    .eq("date", today)
    .order("logged_at", { ascending: true });

  // ── Rail data ───────────────────────────────────────────
  // Water goal: hardcoded 3L pra v1 (DayTargets só tem macros + kcal).
  const railWaterGoal = 3000;

  return (
    <div className="lg:grid lg:grid-cols-[1fr_320px] lg:gap-6 lg:max-w-6xl lg:mx-auto px-5 pb-40">
      <div data-design="2.0" className="max-w-lg mx-auto lg:mx-0 w-full pt-8 space-y-4">
        <div className="flex justify-end no-print">
          <PrintButton label="Imprimir plano" />
        </div>
        {alerts && alerts.length > 0 && <AlertsBanner alerts={alerts} />}
        {dayTargets && <DayTypeSwitcher targets={dayTargets} />}
        <NutritionPlanView
          plan={plan}
          patientId={patient.id}
          completedMealIds={Array.from(mealIds)}
          source={source}
        />
        {todayFoodLogs && todayFoodLogs.length > 0 && (
          <TodayFoodLogList logs={todayFoodLogs} />
        )}
        <HydrationTracker patientId={patient.id} initialWaterMl={initialWaterMl} />
        <CatalogShortcut kind="recipe" label="Variar uma refeição do plano" />
        {shoppingList && shoppingList.length > 0 && <ShoppingListGrid list={shoppingList} />}
      </div>
      <ContextualTutorialHint routeMatch="/nutricao" />
      <DesktopRail>
        <HydrationRingCard currentMl={initialWaterMl} goalMl={railWaterGoal} />
        <SubstitutionRailCard />
        <PhotoMealButton />
      </DesktopRail>
    </div>
  );
}
