import type { Metadata } from "next";
import { EnglishSeoLanding } from "@/components/seo/english-seo-landing";
import { languageAlternatesFor } from "@/lib/seo/markets";

const TITLE = "Online Personal Trainer | Training Plans and Progress Tracking in Apexy";
const DESCRIPTION =
  "Find online personal trainer support through Apexy. Individual training plans, workout execution, progress tracking, and client communication in one app.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/en/personal-trainer-online",
    languages: languageAlternatesFor("personalTrainerOnline"),
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/en/personal-trainer-online",
    type: "website",
    locale: "en_US",
    alternateLocale: ["pt_BR"],
  },
};

export default function PersonalTrainerOnlinePage() {
  return (
    <EnglishSeoLanding
      url="/en/personal-trainer-online"
      title={TITLE}
      description={DESCRIPTION}
      breadcrumbName="Online Personal Trainer"
      analyticsIntent="personal_trainer_online"
      eyebrow="Online personal trainer"
      h1="Online personal training,"
      h1Highlight="with the workout data included."
      subheadline="Apexy helps trainers and clients keep programming, execution, progress, and communication in one place. The trainer brings the expertise; the app keeps the daily behavior visible."
      primaryCta={{ label: "Find trainer support", href: "/nutricionistas?especialidade=personal_trainer" }}
      secondaryCta={{ label: "Start free", href: "/login" }}
      benefits={[
        {
          label: "Plan",
          title: "Individual programming beats generic PDFs",
          body: "A trainer can adapt exercises, frequency, volume, and progression to the client's equipment, schedule, and goal.",
        },
        {
          label: "Execution",
          title: "Workout screen built for the set",
          body: "The app can keep exercise guidance, load logging, rest timing, and history close to the moment of training.",
        },
        {
          label: "Progress",
          title: "Real data between check-ins",
          body: "Instead of relying only on messages, the trainer can review workouts, loads, adherence, and progress trends.",
        },
        {
          label: "Remote",
          title: "Useful for gym and home clients",
          body: "Online training works best when the plan respects available equipment and the app keeps execution clear.",
        },
        {
          label: "Business",
          title: "A public profile can become a growth asset",
          body: "Trainer pages can capture demand from search, referrals, and content without sending every lead to social DMs.",
        },
        {
          label: "US",
          title: "Market-aware defaults",
          body: "The US experience can use English, USD pricing, and imperial units while Brazil keeps local defaults.",
        },
      ]}
      steps={[
        { number: 1, title: "Choose the trainer fit", body: "Start from specialty, goal, availability, and public profile information." },
        { number: 2, title: "Share context", body: "Goals, injury history, equipment, training age, and weekly availability shape the plan." },
        { number: 3, title: "Train inside Apexy", body: "The client follows the plan and logs what actually happened." },
        { number: 4, title: "Adjust from evidence", body: "The trainer can refine programming using adherence and performance data." },
      ]}
      socialProof={[
        { stat: "Plan", label: "Individualized" },
        { stat: "Data", label: "Between sessions" },
        { stat: "PWA", label: "Easy access" },
        { stat: "US", label: "English market" },
      ]}
      faq={[
        {
          question: "Does online personal training work?",
          answer:
            "It can work very well when programming is individualized, progression is tracked, and communication is consistent. Apexy is designed to support those pieces in one app.",
        },
        {
          question: "Do I need a gym?",
          answer:
            "No. A trainer can prescribe for home, gym, or outdoor training if they understand the equipment and constraints before writing the plan.",
        },
        {
          question: "Can the trainer see my progress?",
          answer:
            "The product is structured so workout logs, adherence, and progress signals can stay connected to the professional relationship.",
        },
        {
          question: "Is this only for trainers in Brazil?",
          answer:
            "No. Brazil is a core market, but the US pages and market defaults are part of the broader international foundation.",
        },
      ]}
      closingHeadline="Remote coaching needs more than a chat thread."
      closingBody="Use Apexy to keep the plan, the workout, and the progress record in the same place."
      closingCta={{ label: "Start free", href: "/login" }}
    />
  );
}
