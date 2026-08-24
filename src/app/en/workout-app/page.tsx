import type { Metadata } from "next";
import { EnglishSeoLanding } from "@/components/seo/english-seo-landing";
import { getPlatformStats, formatStat } from "@/lib/seo/platform-stats";
import { languageAlternatesFor } from "@/lib/seo/markets";

export const revalidate = 3600;

const TITLE = "Workout App | 3D Exercise Guidance and Training Progress in Apexy";
const DESCRIPTION =
  "Apexy is a workout app with 3D exercise guidance, load tracking, PR detection, rest timers, and optional personal trainer support.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/en/workout-app",
    languages: languageAlternatesFor("workoutApp"),
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/en/workout-app",
    type: "website",
    locale: "en_US",
    alternateLocale: ["pt_BR"],
  },
};

export default async function WorkoutAppPage() {
  const stats = await getPlatformStats();
  const exerciseCount = formatStat(stats.exerciseCount, "approximate");
  const exerciseCountFull = formatStat(stats.exerciseCount, "full");

  return (
    <EnglishSeoLanding
      url="/en/workout-app"
      title={TITLE}
      description={DESCRIPTION}
      breadcrumbName="Workout App"
      analyticsIntent="workout_app"
      eyebrow="Workout app"
      h1="A workout app for people who actually train,"
      h1Highlight="not just track."
      subheadline={`${exerciseCountFull} exercises cataloged with 3D guidance, execution notes, load tracking, rest timers, and progress signals. Start free, then bring in a personal trainer when you want individualized programming.`}
      primaryCta={{ label: "Start free", href: "/login" }}
      secondaryCta={{ label: "Find trainers", href: "/nutricionistas?especialidade=personal_trainer" }}
      benefits={[
        {
          label: "Library",
          title: `${exerciseCount} exercises with guidance`,
          body: "Exercises can include movement guidance, technical notes, and muscle context so users are less lost during execution.",
        },
        {
          label: "Progress",
          title: "Load tracking and PR signals",
          body: "Record sets, reps, load, and effort so progression becomes visible instead of scattered across notes.",
        },
        {
          label: "Flow",
          title: "Rest timer built for execution",
          body: "The workout screen is designed for training flow: exercise, set logging, rest, and progress without context switching.",
        },
        {
          label: "Flexible",
          title: "Gym, home, or outdoor training",
          body: "Training can adapt to the equipment a user has available, from bodyweight work to full gym sessions.",
        },
        {
          label: "Coaching",
          title: "Optional professional layer",
          body: "A personal trainer can prescribe and adjust the plan while the user keeps execution data in the app.",
        },
        {
          label: "PWA",
          title: "Works through the browser",
          body: "Apexy is installable as a PWA, reducing App Store friction and making sharing easier.",
        },
      ]}
      steps={[
        { number: 1, title: "Start the app", body: "Create a free account and choose your training context." },
        { number: 2, title: "Use a plan", body: "Follow a starter plan or work with a trainer for an individualized program." },
        { number: 3, title: "Train and log sets", body: "Record load, reps, effort, and rest without leaving the workout flow." },
        { number: 4, title: "Review progress", body: "Use history and PR signals to understand what is improving." },
      ]}
      socialProof={[
        { stat: exerciseCountFull, label: "Exercises" },
        { stat: "3D", label: "Guidance ready" },
        { stat: "PR", label: "Progress signals" },
        { stat: "PWA", label: "Installable app" },
      ]}
      faq={[
        {
          question: "Is Apexy free as a workout app?",
          answer:
            "Patients can start free. Paid moments are tied to professional services or premium workflows, not basic access to the product experience.",
        },
        {
          question: "Can I train at home?",
          answer:
            "Yes. The workout experience can support bodyweight, dumbbells, bands, and gym equipment depending on the plan and available exercise data.",
        },
        {
          question: "Does Apexy work with a personal trainer?",
          answer:
            "Yes. Apexy is built to let a trainer prescribe and adjust plans while the user executes workouts and logs progress inside the same app.",
        },
        {
          question: "Does the US version use imperial units?",
          answer:
            "Yes. For United States visitors, Apexy can default to imperial units while keeping metric defaults for Brazil and most other countries.",
        },
      ]}
      closingHeadline="Training progress should be easier to see."
      closingBody="Use Apexy as the app layer, then add a professional when your goals need more precision."
      closingCta={{ label: "Start free", href: "/login" }}
    />
  );
}
