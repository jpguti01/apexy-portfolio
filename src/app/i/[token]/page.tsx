import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { ApexySymbol } from "@/components/brand/apexy-logo";
import { DoctorCard } from "./_components/doctor-card";
import { InvalidState } from "./_components/invalid-state";
import { ClaimForm } from "./_components/claim-form";

interface Props {
  params: Promise<{ token: string }>;
}

type PreviewResponse =
  | {
      status: "valid";
      patient: { name: string };
      doctor: {
        name: string;
        avatar_url: string | null;
        specialty: string;
        registration: string | null;
      };
      summary: {
        has_nutrition_plan: boolean;
        has_workout_plan: boolean;
        has_anamnese: boolean;
      };
    }
  | { status: "invalid" };

export default async function InvitationLanding({ params }: Props) {
  const { token } = await params;
  const t = await getTranslations("invitations.landing");

  const h = await headers();
  const protocol = h.get("x-forwarded-proto") ?? "http";
  const host = h.get("host") ?? "localhost:3000";
  const origin = `${protocol}://${host}`;

  const res = await fetch(
    `${origin}/api/invitations/preview?token=${encodeURIComponent(token)}`,
    { cache: "no-store" },
  );
  const data: PreviewResponse = await res.json();

  if (data.status !== "valid") {
    return <InvalidState />;
  }

  const features: string[] = [];
  if (data.summary.has_nutrition_plan)
    features.push(t("feature_nutrition", { days: 7 }));
  if (data.summary.has_workout_plan)
    features.push(t("feature_workout", { freq: 4 }));
  if (data.summary.has_anamnese) features.push(t("feature_anamnese"));

  return (
    <div className="min-h-screen flex flex-col items-center px-6 py-12 bg-app-bg">
      <ApexySymbol size={56} />

      <DoctorCard
        name={data.doctor.name}
        avatarUrl={data.doctor.avatar_url}
        specialty={data.doctor.specialty}
        registration={data.doctor.registration}
      />

      <div className="w-full max-w-sm mt-10">
        <h1 className="text-2xl font-bold text-text-primary text-center font-syne">
          {features.length > 0
            ? t("ready_title", { name: data.patient.name })
            : t("empty_title", { name: data.patient.name })}
        </h1>

        {features.length > 0 && (
          <ul className="mt-6 space-y-2.5">
            {features.map((f) => (
              <li
                key={f}
                className="flex items-center gap-2 text-sm text-text-primary"
              >
                <span className="text-brand-primary">✓</span>
                {f}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-8">
          <ClaimForm token={token} />
        </div>

        <p className="mt-6 text-xs text-text-muted text-center">
          {t("terms_notice")}
        </p>
      </div>
    </div>
  );
}
