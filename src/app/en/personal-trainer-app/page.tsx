import type { Metadata } from "next";
import { EnglishSeoLanding } from "@/components/seo/english-seo-landing";
import { formatStat, getPlatformStats } from "@/lib/seo/platform-stats";

export const revalidate = 3600;

const TITLE = "Personal Trainer App | Workout Plans, Client Progress, and Coaching";
const DESCRIPTION =
  "Apexy is a personal trainer app for workout plans, exercise guidance, client progress, check-ins, and online coaching support.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/en/personal-trainer-app" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/en/personal-trainer-app",
    type: "website",
    locale: "en_US",
  },
};

export default async function PersonalTrainerAppPage() {
  const stats = await getPlatformStats();
  const exerciseCount = formatStat(stats.exerciseCount, "full");

  return (
    <EnglishSeoLanding
      url="/en/personal-trainer-app"
      title={TITLE}
      description={DESCRIPTION}
      breadcrumbName="Personal Trainer App"
      analyticsIntent="personal_trainer_app"
      eyebrow="Personal trainer app"
      h1="A personal trainer app for"
      h1Highlight="plans that actually get executed."
      subheadline={`Apexy helps trainers and clients keep workout plans, execution data, check-ins, and progress in one place. The platform already has ${exerciseCount} exercises cataloged and a training experience designed for real sessions.`}
      primaryCta={{ label: "Start free", href: "/login" }}
      secondaryCta={{ label: "See US pricing", href: "/en/pricing" }}
      benefits={[
        {
          label: "Plans",
          title: "Workout programming with context",
          body: "Training plans can account for equipment, goals, frequency, and progression without getting buried in chat threads.",
        },
        {
          label: "Execution",
          title: "Built around the workout flow",
          body: "Exercise guidance, set logging, rest timing, and history stay close to the moment the user is training.",
        },
        {
          label: "Progress",
          title: "More signal between check-ins",
          body: "Trainers can review adherence, load, reps, and progress patterns instead of relying only on memory or messages.",
        },
        {
          label: "Client",
          title: "Useful for gym and home training",
          body: "Apexy can support different training contexts, from bodyweight plans to full gym sessions.",
        },
        {
          label: "Business",
          title: "A public profile can become a lead channel",
          body: "Professional pages and marketplace discovery help trainers move beyond social DMs as the only source of demand.",
        },
        {
          label: "PWA",
          title: "No app store friction",
          body: "Apexy works as an installable web app, which makes sharing and onboarding easier for clients.",
        },
      ]}
      comparison={{
        title: "Apexy vs scattered training workflows",
        subtitle:
          "Training software should help the client execute and help the trainer understand what changed. Apexy keeps both sides closer together.",
        cta: { label: "See professional plans", href: "/en/pricing" },
        items: [
          {
            label: "Instead of PDFs",
            title: "Plans that stay usable",
            body: "A static PDF can describe a workout, but it does not capture execution, progression, rest, or adherence.",
            points: [
              "Exercise guidance can stay near the session",
              "Set history and load tracking build context",
              "The plan can evolve from real workout data",
            ],
          },
          {
            label: "Instead of chat-only coaching",
            title: "Less lost training context",
            body: "Chat is good for communication, but poor as a system of record for programming and progress.",
            points: [
              "Workout logs are easier to review",
              "Progress does not depend on screenshots",
              "Clients keep one place for plan and execution",
            ],
          },
          {
            label: "Instead of generic workout trackers",
            title: "A trainer-ready layer",
            body: "Generic trackers focus on the individual user. Apexy is structured for the relationship between trainer and client.",
            points: [
              "Professional profiles can support discovery",
              "Client plans and follow-up can stay connected",
              "Business workflows can sit beside coaching",
            ],
          },
        ],
      }}
      steps={[
        { number: 1, title: "Create an account", body: "Start with your training context, preferences, and goals." },
        { number: 2, title: "Use or receive a plan", body: "Follow a starter flow or work with a trainer for individualized programming." },
        { number: 3, title: "Train and log", body: "Record sets, reps, load, effort, and rest while the session is happening." },
        { number: 4, title: "Review progress", body: "Use workout history to understand what is improving and what needs adjustment." },
      ]}
      socialProof={[
        { stat: exerciseCount, label: "Exercises cataloged" },
        { stat: "3D", label: "Guidance ready" },
        { stat: "PR", label: "Progress signals" },
        { stat: "PWA", label: "Installable app" },
      ]}
      faq={[
        {
          question: "Is Apexy for trainers or clients?",
          answer:
            "Both. Clients get a workout app, while trainers can use the professional layer for plans, follow-up, client context, and growth.",
        },
        {
          question: "Can a trainer use Apexy for online coaching?",
          answer:
            "Yes. Apexy is structured for remote coaching where programming, execution, progress, and communication need to stay connected.",
        },
        {
          question: "Can clients start free?",
          answer:
            "Yes. Patients and clients can start free. Professional services and premium workflows create the paid moments.",
        },
        {
          question: "Does Apexy support US users?",
          answer:
            "Yes. The English market experience uses US-oriented copy, USD pricing on market pages, and imperial unit defaults for United States visitors.",
        },
      ]}
      closingHeadline="Give the training plan a better place to live."
      closingBody="Start free and keep workouts, progress, and coaching context in the same app."
      closingCta={{ label: "Start free", href: "/login" }}
    />
  );
}
