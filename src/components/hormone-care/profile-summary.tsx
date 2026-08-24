"use client";

import {
  Dumbbell,
  Pencil,
  ShieldCheck,
  Stethoscope,
  Trophy,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { HormoneCareProfile } from "@/lib/hormone-care/types";

type Props = {
  profile: HormoneCareProfile;
  onEdit: () => void;
};

export function HormoneProfileSummary({ profile, onEdit }: Props) {
  const t = useTranslations("hormone-care");
  const noUse = profile.pathway === "no_hormone_use";

  return (
    <section className="border-y border-[var(--color-hairline)] py-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="apex-icon-tile h-10 w-10 flex-none">
            {noUse ? (
              <ShieldCheck size={19} className="text-brand-primary" />
            ) : (
              <Dumbbell size={19} className="text-brand-primary" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase text-text-muted">
              {t("profile.current_status")}
            </p>
            <h2 className="mt-1 font-syne text-base font-bold text-text-primary">
              {t(`activation.${profile.pathway}_title`)}
            </h2>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Trophy size={13} />
                {t(`activation.sports_${profile.sports_context}`)}
              </span>
              {!noUse && (
                <span className="inline-flex items-center gap-1.5">
                  <Stethoscope size={13} />
                  {t(
                    profile.medical_supervision
                      ? "profile.supervised"
                      : "profile.not_supervised",
                  )}
                </span>
              )}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-4 text-xs font-semibold text-text-primary"
        >
          <Pencil size={14} />
          {t("profile.edit")}
        </button>
      </div>
    </section>
  );
}
