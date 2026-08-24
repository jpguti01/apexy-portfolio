import type { Metadata } from "next";
import { EnglishSeoLanding } from "@/components/seo/english-seo-landing";
import { getPlatformStats, formatStat } from "@/lib/seo/platform-stats";
import { languageAlternatesFor } from "@/lib/seo/markets";

export const revalidate = 3600;

const TITLE = "Meal Planner App | Food Logging, Meal Plans, and Nutrition Follow-Up";
const DESCRIPTION =
  "Apexy is a meal planner app for food logging, meal plans, nutrition check-ins, and professional follow-up. Start free with English and US defaults.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/en/meal-planner-app",
    languages: languageAlternatesFor("mealPlannerApp"),
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/en/meal-planner-app",
    type: "website",
    locale: "en_US",
    alternateLocale: ["pt_BR"],
  },
};

export default async function MealPlannerAppPage() {
  const stats = await getPlatformStats();
  const foodCount = formatStat(stats.foodLibraryCount, "approximate");
  const foodCountFull = new Intl.NumberFormat("en-US").format(stats.foodLibraryCount);

  return (
    <EnglishSeoLanding
      url="/en/meal-planner-app"
      title={TITLE}
      description={DESCRIPTION}
      breadcrumbName="Meal Planner App"
      analyticsIntent="meal_planner_app"
      eyebrow="Meal planner app"
      h1="Meal planning should connect to"
      h1Highlight="real follow-up."
      subheadline={`Apexy combines meal plans, food logs, daily check-ins, and professional context in one app. The food catalog currently includes ${foodCountFull} items, with Brazil as the deepest local database and a US-ready product foundation for language, currency, and units.`}
      primaryCta={{ label: "Start free", href: "/login" }}
      secondaryCta={{ label: "Find nutrition support", href: "/nutricionistas?especialidade=nutricionista" }}
      benefits={[
        {
          label: "Planning",
          title: "Meal plans stay usable after the visit",
          body: "The plan does not disappear into a PDF. It can stay connected to daily logs, check-ins, and progress context.",
        },
        {
          label: "Logging",
          title: "Lower-friction food tracking",
          body: "Apexy is designed around fast food logging so users are more likely to record what actually happened.",
        },
        {
          label: "Catalog",
          title: `${foodCount} food items today`,
          body: "The catalog is strongest in Brazil today, and the international structure is ready to expand country-specific data over time.",
        },
        {
          label: "Context",
          title: "Progress signals in the same app",
          body: "Weight, adherence, training, mood, and check-ins can give the professional a better view than a one-off conversation.",
        },
        {
          label: "Market",
          title: "US visitors get English defaults",
          body: "The US experience uses English, USD pricing, and imperial units while Brazil keeps Portuguese, BRL, and metric units.",
        },
        {
          label: "Care",
          title: "AI supports, professionals decide",
          body: "Apex AI can help organize and log, but individualized nutrition care should come from a qualified human professional.",
        },
      ]}
      steps={[
        { number: 1, title: "Start free", body: "Create a patient account with your country, language, and unit preferences." },
        { number: 2, title: "Track meals", body: "Log food quickly and keep daily behavior visible." },
        { number: 3, title: "Use a plan", body: "Follow a plan in the app or connect with a professional for individualized guidance." },
        { number: 4, title: "Review and adjust", body: "Use progress and adherence data to improve the next decision." },
      ]}
      socialProof={[
        { stat: foodCountFull, label: "Food catalog" },
        { stat: "Free", label: "Patient start" },
        { stat: "US", label: "English defaults" },
        { stat: "AI", label: "Assisted logging" },
      ]}
      faq={[
        {
          question: "Is Apexy a meal planner app or a nutrition coaching app?",
          answer:
            "It is both an app layer and a professional workflow. Patients can log meals and follow plans, while professionals can use the same context for follow-up.",
        },
        {
          question: "Can I use it without a nutritionist?",
          answer:
            "Yes. Patients can start free and use the app for logging and tracking. Professional support can be added when individualized guidance is needed.",
        },
        {
          question: "Does Apexy have US pricing?",
          answer:
            "Yes. US market pages use USD pricing and the app can default to imperial units for United States visitors.",
        },
        {
          question: "Is the food database local to every country?",
          answer:
            "Not yet. Brazil currently has the deepest local catalog. The product foundation now supports country-specific expansion for language, currency, units, and data.",
        },
      ]}
      closingHeadline="Do not separate the meal plan from the real week."
      closingBody="Apexy keeps planning, logging, and follow-up closer together."
      closingCta={{ label: "Start free", href: "/login" }}
    />
  );
}
