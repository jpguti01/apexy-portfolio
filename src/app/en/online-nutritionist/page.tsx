import type { Metadata } from "next";
import { EnglishSeoLanding } from "@/components/seo/english-seo-landing";
import { languageAlternatesFor } from "@/lib/seo/markets";

const TITLE = "Online Nutritionist | Video Consultations and Meal Plans in Apexy";
const DESCRIPTION =
  "Find an online nutritionist through Apexy. Video consultations, meal plans in the app, daily food logging, progress tracking, and human professional care.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/en/online-nutritionist",
    languages: languageAlternatesFor("onlineNutritionist"),
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/en/online-nutritionist",
    type: "website",
    locale: "en_US",
    alternateLocale: ["pt_BR"],
  },
};

export default function OnlineNutritionistPage() {
  return (
    <EnglishSeoLanding
      url="/en/online-nutritionist"
      title={TITLE}
      description={DESCRIPTION}
      breadcrumbName="Online Nutritionist"
      analyticsIntent="online_nutritionist"
      eyebrow="Online nutritionist"
      h1="Online nutrition care,"
      h1Highlight="without spreadsheet chaos."
      subheadline="Apexy helps patients connect with verified health professionals and keep the entire follow-up in one app: video visits, meal plans, food logs, progress check-ins, and AI assistance that supports the professional instead of replacing them."
      primaryCta={{ label: "Find a professional", href: "/nutricionistas?especialidade=nutricionista" }}
      secondaryCta={{ label: "Create a free account", href: "/login" }}
      benefits={[
        {
          label: "Care",
          title: "Human plans, not generic diet bots",
          body: "Apex AI can help with logging and follow-up, but the nutrition plan and care decisions stay with a human professional.",
        },
        {
          label: "App",
          title: "Meal plan and logs in one place",
          body: "Patients can receive plans, log meals, check progress, and keep context available for the next consultation.",
        },
        {
          label: "Speed",
          title: "Less friction after the appointment",
          body: "Voice logging, check-ins, reminders, and progress tracking reduce the gap between advice and daily behavior.",
        },
        {
          label: "Global",
          title: "US defaults when visitors are in the US",
          body: "The English experience uses USD pricing and imperial defaults, while Brazil keeps Portuguese, BRL, and metric units.",
        },
        {
          label: "Trust",
          title: "Professional profiles can carry proof",
          body: "Public pages can show specialty, pricing, availability, reviews, credentials, and a direct path to book.",
        },
        {
          label: "Free",
          title: "Patients can start free",
          body: "The patient app can be used without a subscription. Paid moments are tied to professional services or premium workflows.",
        },
      ]}
      steps={[
        { number: 1, title: "Create your account", body: "Start with basic goals, country, language, and unit preferences." },
        { number: 2, title: "Find a professional", body: "Browse public profiles by specialty and fit." },
        { number: 3, title: "Keep the plan in Apexy", body: "Your meal plan, daily logs, and progress signals stay connected." },
        { number: 4, title: "Adjust with context", body: "The professional can review real adherence data instead of guessing from memory." },
      ]}
      socialProof={[
        { stat: "Free", label: "Patient account" },
        { stat: "AI", label: "Assisted logging" },
        { stat: "Video", label: "Consultation ready" },
        { stat: "US", label: "English defaults" },
      ]}
      faq={[
        {
          question: "Does Apexy replace a nutritionist?",
          answer:
            "No. Apexy is infrastructure for care. Apex AI can assist with logging, summaries, and quick guidance, but a nutrition plan should come from a qualified human professional.",
        },
        {
          question: "Can I use Apexy before hiring a professional?",
          answer:
            "Yes. Patients can start with the free app, log meals and progress, and then connect with a professional when they want individualized care.",
        },
        {
          question: "Does the US version use USD?",
          answer:
            "Yes. The US market pages show USD pricing and the app can default to imperial units for United States visitors.",
        },
        {
          question: "Is this only for Brazil?",
          answer:
            "No. Brazil is a strong local market for Apexy, but the product is being structured with country, language, currency, and unit preferences so it can expand globally.",
        },
      ]}
      closingHeadline="Make nutrition follow-up easier to act on."
      closingBody="Start with the free app, then bring in professional support when the moment calls for it."
      closingCta={{ label: "Start free", href: "/login" }}
    />
  );
}
