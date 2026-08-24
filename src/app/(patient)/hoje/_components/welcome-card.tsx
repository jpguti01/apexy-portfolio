"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X } from "lucide-react";

interface Props {
  doctorName: string;
  initiallyOpen: boolean;
}

const STORAGE_KEY = "claim_welcome_dismissed_at";

export function WelcomeCard({ doctorName, initiallyOpen }: Props) {
  const t = useTranslations("invitations.post_claim");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!initiallyOpen) return;
    const dismissed =
      typeof window !== "undefined"
        ? window.localStorage.getItem(STORAGE_KEY)
        : null;
    if (!dismissed) setOpen(true);
  }, [initiallyOpen]);

  function dismiss() {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, new Date().toISOString());
    }
    setOpen(false);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="bg-brand-primary/10 border border-brand-primary/30 rounded-card p-5 relative"
        >
          <button
            onClick={dismiss}
            className="absolute top-3 right-3 text-text-muted hover:text-text-primary"
            aria-label={t("welcome_dismiss")}
          >
            <X size={14} />
          </button>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-primary/20 flex items-center justify-center flex-shrink-0">
              <Sparkles size={18} className="text-brand-primary" />
            </div>
            <div className="flex-1">
              <p className="font-syne font-semibold text-text-primary text-sm">
                {t("welcome_title")}
              </p>
              <p className="text-xs text-text-muted mt-1">
                {t("welcome_body", { doctor_name: doctorName })}
              </p>
              <Link
                href="/nutricao"
                className="inline-block mt-3 text-xs font-semibold text-brand-primary"
              >
                {t("welcome_cta")} →
              </Link>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
