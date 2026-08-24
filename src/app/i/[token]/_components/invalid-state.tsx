import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AlertTriangle } from "lucide-react";
import { ApexySymbol } from "@/components/brand/apexy-logo";

export async function InvalidState() {
  const t = await getTranslations("invitations.invalid");
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-12 bg-app-bg">
      <ApexySymbol size={56} />
      <div className="mt-12 max-w-sm text-center">
        <AlertTriangle size={36} className="mx-auto text-amber-500" />
        <h1 className="font-syne font-bold text-text-primary mt-4 text-lg">
          {t("title")}
        </h1>
        <p className="text-sm text-text-muted mt-2">{t("subtitle")}</p>
        <Link
          href="/login"
          className="inline-block mt-6 px-5 py-2.5 text-sm font-semibold text-text-primary border border-[var(--color-border)] rounded-input hover:border-brand-primary"
        >
          {t("login_link")}
        </Link>
      </div>
    </div>
  );
}
