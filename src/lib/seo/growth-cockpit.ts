import type { SeoRouteKind } from "./markets";
import { marketPath } from "./markets";

export type GrowthIntentStage = "active" | "next" | "gap";
export type GrowthAudience = "patient" | "professional" | "marketplace";

export type GrowthIntent = {
  id: string;
  title: string;
  audience: GrowthAudience;
  stage: GrowthIntentStage;
  routeKind?: SeoRouteKind;
  path?: string;
  primaryMarket: "BR" | "US" | "global";
  searchIntent: string;
  contentAngle: string;
  nextAction: string;
  ownerHint: string;
};

export const GROWTH_INTENTS: GrowthIntent[] = [
  {
    id: "online-nutritionist",
    title: "Online nutritionist",
    audience: "patient",
    stage: "active",
    routeKind: "onlineNutritionist",
    primaryMarket: "US",
    searchIntent: "Find remote nutrition care with app-based follow-up.",
    contentAngle: "Human professional + daily logging + plan in one place.",
    nextAction: "Add comparison section: Apexy vs spreadsheet/PDF follow-up.",
    ownerHint: "Landing + marketplace",
  },
  {
    id: "meal-planner-app",
    title: "Meal planner app",
    audience: "patient",
    stage: "active",
    routeKind: "mealPlannerApp",
    primaryMarket: "US",
    searchIntent: "Plan meals, log food, and track nutrition adherence.",
    contentAngle: "Meal planning connected to real follow-up, not a static PDF.",
    nextAction: "Create food catalog expansion backlog by US grocery staples.",
    ownerHint: "Landing + catalog",
  },
  {
    id: "workout-app",
    title: "Workout app",
    audience: "patient",
    stage: "active",
    routeKind: "workoutApp",
    primaryMarket: "US",
    searchIntent: "Find an app for guided workouts and progress tracking.",
    contentAngle: "3D guidance, PR signals, and optional coach layer.",
    nextAction: "Add screenshots/video snippets of workout execution.",
    ownerHint: "Landing + product media",
  },
  {
    id: "personal-trainer-online",
    title: "Online personal trainer",
    audience: "marketplace",
    stage: "active",
    routeKind: "personalTrainerOnline",
    primaryMarket: "US",
    searchIntent: "Hire or compare online personal training support.",
    contentAngle: "Remote coaching with workout data, not just chat.",
    nextAction: "Add trainer profile examples and lead capture CTA.",
    ownerHint: "Landing + professional profiles",
  },
  {
    id: "nutrition-coaching-app",
    title: "Nutrition coaching app",
    audience: "patient",
    stage: "active",
    path: "/en/nutrition-coaching-app",
    primaryMarket: "US",
    searchIntent: "Compare apps for nutrition coaching, meal plans, and follow-up.",
    contentAngle: "Meal plans, logs, progress, and human care in one loop.",
    nextAction: "Add a lead magnet for a weekly nutrition follow-up template.",
    ownerHint: "Long-tail landing",
  },
  {
    id: "personal-trainer-app",
    title: "Personal trainer app",
    audience: "professional",
    stage: "active",
    path: "/en/personal-trainer-app",
    primaryMarket: "US",
    searchIntent: "Find app software for trainer plans and client progress.",
    contentAngle: "Workout execution data plus trainer growth layer.",
    nextAction: "Add product screenshots from workout execution and trainer workspace.",
    ownerHint: "Long-tail landing",
  },
  {
    id: "fitness-coach-software",
    title: "Fitness coach software",
    audience: "professional",
    stage: "active",
    path: "/en/fitness-coach-software",
    primaryMarket: "US",
    searchIntent: "Professionals searching for client management software.",
    contentAngle: "Client plans, payments, follow-ups, content, and marketplace in one OS.",
    nextAction: "A/B test calculator CTA against a short professional lead form.",
    ownerHint: "Professional acquisition",
  },
  {
    id: "nutritionist-software",
    title: "Nutritionist software",
    audience: "professional",
    stage: "next",
    primaryMarket: "global",
    searchIntent: "Nutritionists comparing software for meal plans and client tracking.",
    contentAngle: "Professional workflow plus patient app adherence loop.",
    nextAction: "Create BR and EN pages for professional software.",
    ownerHint: "Professional acquisition",
  },
  {
    id: "gym-member-app",
    title: "Gym member app",
    audience: "professional",
    stage: "gap",
    primaryMarket: "BR",
    searchIntent: "Gyms need member retention, training plans, and engagement.",
    contentAngle: "Apex for gyms: retention, check-ins, member cockpit, owner dashboard.",
    nextAction: "Turn existing academy/gym specs into a public landing.",
    ownerHint: "Gym vertical",
  },
];

export function growthIntentUrl(intent: GrowthIntent, market: "br" | "us"): string | null {
  if (intent.routeKind) return marketPath(intent.routeKind, market);
  if (market === "us" && intent.path?.startsWith("/en")) return intent.path;
  return null;
}

export function growthStageLabel(stage: GrowthIntentStage): string {
  if (stage === "active") return "Publicado";
  if (stage === "next") return "Próximo";
  return "Gap";
}
