import { requirePortal } from "@/lib/auth/require";
import { PortfolioEditor } from "@/components/doctor/portfolio/portfolio-editor";
import { getTranslations } from "next-intl/server";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ topic?: string; angle?: string }>;
}

export default async function NewPortfolioPage({ searchParams }: PageProps) {
  await requirePortal("doctor");
  const t = await getTranslations("doctor.marketplace.new_content");
  const params = await searchParams;
  const topic = cleanParam(params.topic);
  const angle = cleanParam(params.angle);
  const initial = topic || angle
    ? {
        title: topic || t("case.default_title"),
        description: angle || null,
        before_url: null,
        after_url: "",
        duration_label: null,
        consent_obtained: false,
        status: "draft" as const,
      }
    : undefined;

  return (
    <div className="py-2">
      <PortfolioEditor initial={initial} />
    </div>
  );
}

function cleanParam(value: string | undefined): string {
  return (value ?? "").trim().slice(0, 240);
}
