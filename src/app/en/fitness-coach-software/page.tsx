import type { Metadata } from "next";
import { EnglishSeoLanding } from "@/components/seo/english-seo-landing";
import { FitnessCoachRoiCalculator } from "@/components/seo/fitness-coach-roi-calculator";

const TITLE = "Fitness Coach Software | Clients, Plans, Payments, and Growth";
const DESCRIPTION =
  "Apexy is fitness coach software for client plans, workout tracking, nutrition context, payments, content, AI assistance, and marketplace growth.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/en/fitness-coach-software" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/en/fitness-coach-software",
    type: "website",
    locale: "en_US",
  },
};

export default function FitnessCoachSoftwarePage() {
  return (
    <EnglishSeoLanding
      url="/en/fitness-coach-software"
      title={TITLE}
      description={DESCRIPTION}
      breadcrumbName="Fitness Coach Software"
      analyticsIntent="fitness_coach_software"
      eyebrow="Fitness coach software"
      h1="Fitness coaching needs"
      h1Highlight="more than scattered tools."
      subheadline="Apexy brings client plans, training execution, nutrition context, payments, content, AI assistance, and marketplace discovery into one operating layer for modern health and fitness professionals."
      primaryCta={{ label: "Start professional setup", href: "/signup-pro" }}
      secondaryCta={{ label: "See US pricing", href: "/en/pricing" }}
      benefits={[
        {
          label: "Clients",
          title: "Plans and client context in one place",
          body: "Keep workout plans, nutrition context, check-ins, progress, and notes connected instead of jumping between spreadsheets and messages.",
        },
        {
          label: "Follow-up",
          title: "Know what happened between sessions",
          body: "Adherence, training history, check-ins, and progress signals help the coach make better next decisions.",
        },
        {
          label: "Revenue",
          title: "Built with paid services in mind",
          body: "Professional plans, marketplace visibility, and payments can work together so coaching is easier to package and sell.",
        },
        {
          label: "Content",
          title: "A growth layer beyond DMs",
          body: "Public profiles, content, and SEO pages can turn expertise into discoverable demand over time.",
        },
        {
          label: "AI",
          title: "Apex AI reduces admin drag",
          body: "AI assistance can help organize drafts, summaries, and follow-up, while the professional keeps control of the care relationship.",
        },
        {
          label: "Markets",
          title: "US and Brazil commercial defaults",
          body: "Apexy supports market-aware language, currency, and unit defaults so professionals can grow across borders.",
        },
      ]}
      comparison={{
        title: "Apexy vs generic business tools",
        subtitle:
          "A coach can run operations with a CRM, spreadsheets, payments, and social DMs. Apexy is built so the coaching workflow and growth workflow reinforce each other.",
        cta: { label: "Review US pricing", href: "/en/pricing" },
        items: [
          {
            label: "Instead of a generic CRM",
            title: "Built around client outcomes",
            body: "A normal CRM tracks relationships. Fitness coaching also needs plans, adherence, progress, and session context.",
            points: [
              "Client context includes training and nutrition signals",
              "Follow-up can connect to real behavior",
              "The professional workspace reflects coaching work",
            ],
          },
          {
            label: "Instead of tool stacking",
            title: "Fewer disconnected systems",
            body: "Stacking forms, spreadsheets, payment links, and chat tools creates friction for both coach and client.",
            points: [
              "Plans, check-ins, and payments can share context",
              "The client gets one daily app surface",
              "The coach gets a clearer operating layer",
            ],
          },
          {
            label: "Instead of social-only acquisition",
            title: "Organic demand can compound",
            body: "Social DMs are useful, but search pages, public profiles, and tracked CTAs create assets that keep working.",
            points: [
              "SEO pages can capture specific buying intent",
              "Public profiles can convert referral traffic",
              "Growth events show which intent is working",
            ],
          },
        ],
      }}
      extraSections={<FitnessCoachRoiCalculator />}
      steps={[
        { number: 1, title: "Set up the professional account", body: "Create your workspace, profile, services, and market preferences." },
        { number: 2, title: "Bring clients into the app", body: "Connect plans, training, nutrition context, and check-ins." },
        { number: 3, title: "Use data for follow-up", body: "Review adherence and progress before the next adjustment." },
        { number: 4, title: "Grow with public demand", body: "Use profile pages, content, and SEO routes as long-term acquisition assets." },
      ]}
      socialProof={[
        { stat: "Plans", label: "Training and nutrition context" },
        { stat: "AI", label: "Admin assistance" },
        { stat: "USD", label: "US price book" },
        { stat: "PWA", label: "Fast client access" },
      ]}
      faq={[
        {
          question: "What kind of professionals can use Apexy?",
          answer:
            "Apexy is useful for nutritionists, personal trainers, fitness coaches, and health professionals who need client plans, follow-up, content, and growth tools.",
        },
        {
          question: "Is Apexy a CRM?",
          answer:
            "It covers CRM-like needs, but it is more specific to health and fitness coaching: plans, execution, progress, marketplace, and AI assistance are part of the same product.",
        },
        {
          question: "Does it support payments?",
          answer:
            "The product is structured around professional plans, paid services, and marketplace workflows, with regional pricing foundations for Brazil and the United States.",
        },
        {
          question: "Can this help with organic growth?",
          answer:
            "Yes. Public profiles, market pages, SEO landing pages, and tracked CTAs create a growth system that can compound without relying only on paid ads.",
        },
      ]}
      closingHeadline="Turn coaching operations into a growth asset."
      closingBody="Use Apexy to keep clients, plans, data, and demand closer together."
      closingCta={{ label: "Start professional setup", href: "/signup-pro" }}
    />
  );
}
