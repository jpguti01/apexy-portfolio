import type { Metadata } from "next";
import { EnglishSeoLanding } from "@/components/seo/english-seo-landing";

const TITLE = "Nutrition Coaching App | Meal Plans, Food Logs, and Follow-Up";
const DESCRIPTION =
  "Apexy is a nutrition coaching app for meal plans, food logging, check-ins, progress tracking, and professional follow-up in one place.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/en/nutrition-coaching-app" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/en/nutrition-coaching-app",
    type: "website",
    locale: "en_US",
  },
};

export default function NutritionCoachingAppPage() {
  return (
    <EnglishSeoLanding
      url="/en/nutrition-coaching-app"
      title={TITLE}
      description={DESCRIPTION}
      breadcrumbName="Nutrition Coaching App"
      analyticsIntent="nutrition_coaching_app"
      eyebrow="Nutrition coaching app"
      h1="Nutrition coaching works better when"
      h1Highlight="the follow-up is visible."
      subheadline="Apexy connects meal plans, food logs, daily check-ins, progress signals, and professional context. Patients can start free, while nutrition professionals get a clearer view of what happens between appointments."
      primaryCta={{ label: "Start free", href: "/login" }}
      secondaryCta={{ label: "Find nutrition support", href: "/nutricionistas?especialidade=nutricionista" }}
      benefits={[
        {
          label: "Adherence",
          title: "See the week, not just the appointment",
          body: "Food logs, check-ins, progress updates, and plan history help turn coaching into an ongoing loop instead of a single conversation.",
        },
        {
          label: "Planning",
          title: "Meal plans stay connected to behavior",
          body: "Plans can live beside daily tracking, so the user and professional can understand whether the plan is actually being followed.",
        },
        {
          label: "Professional",
          title: "A better operating layer for nutritionists",
          body: "Nutrition professionals can use client context, content, payments, and marketplace presence without splitting work across too many tools.",
        },
        {
          label: "Patient",
          title: "Free start for patients",
          body: "Users can begin with logging, check-ins, and plan access before they decide to add individualized professional care.",
        },
        {
          label: "AI",
          title: "AI supports the workflow",
          body: "Apex AI can help organize, log, and summarize, while nutrition decisions remain grounded in human professional care.",
        },
        {
          label: "Market",
          title: "US and Brazil ready",
          body: "The product foundation supports country, language, currency, and unit preferences so users do not land in the wrong context.",
        },
      ]}
      comparison={{
        title: "Apexy vs generic tracking tools",
        subtitle:
          "Most nutrition tools capture numbers. Apexy is built to keep those numbers connected to coaching context and professional follow-up.",
        cta: { label: "Compare with US pricing", href: "/en/pricing" },
        items: [
          {
            label: "Instead of spreadsheets",
            title: "Less manual follow-up work",
            body: "Spreadsheets can hold data, but they rarely keep the patient engaged or make the next coaching decision easier.",
            points: [
              "Meal logs and progress stay in the same app",
              "Check-ins reduce dependence on manual messages",
              "Professional context stays connected to the plan",
            ],
          },
          {
            label: "Instead of calorie-only apps",
            title: "More than a food diary",
            body: "Calorie trackers can be useful, but coaching needs goals, adherence, progress, and a human decision loop.",
            points: [
              "Meal planning can live beside daily behavior",
              "AI assists logging without replacing care",
              "Professional support can be added when needed",
            ],
          },
          {
            label: "Instead of chat threads",
            title: "Better memory between sessions",
            body: "Messages are easy to lose. Apexy keeps the plan, logs, and follow-up signals in a structure that can compound over time.",
            points: [
              "Progress signals are easier to review",
              "Patients do not need to repeat the same context",
              "Coaches can act from evidence, not memory",
            ],
          },
        ],
      }}
      steps={[
        { number: 1, title: "Start the app", body: "Create a free account with your country, language, and unit preferences." },
        { number: 2, title: "Track daily behavior", body: "Log meals, check progress, and keep adherence visible." },
        { number: 3, title: "Add professional support", body: "Bring in a nutritionist when you need individualized guidance." },
        { number: 4, title: "Adjust with evidence", body: "Use real context from the week to improve the next decision." },
      ]}
      socialProof={[
        { stat: "Free", label: "Patient start" },
        { stat: "Plans", label: "Connected to logs" },
        { stat: "AI", label: "Assisted follow-up" },
        { stat: "US", label: "Localized defaults" },
      ]}
      faq={[
        {
          question: "What is a nutrition coaching app?",
          answer:
            "It is software that helps connect meal planning, food logging, progress tracking, check-ins, and professional guidance so the coaching process is easier to follow.",
        },
        {
          question: "Can patients use Apexy without a nutritionist?",
          answer:
            "Yes. Patients can start free with app-based tracking and then add professional care when they want individualized guidance.",
        },
        {
          question: "Is this for professionals too?",
          answer:
            "Yes. Apexy is built for both sides: patients get a daily app, while professionals get workflow, client context, and marketplace tools.",
        },
        {
          question: "Does Apexy make the nutrition decisions?",
          answer:
            "No. Apex AI can assist with organization and logging, but individualized care should come from qualified human professionals.",
        },
      ]}
      closingHeadline="Keep nutrition coaching connected to the real week."
      closingBody="Start free, then bring in professional support when your goals need more precision."
      closingCta={{ label: "Start free", href: "/login" }}
    />
  );
}
