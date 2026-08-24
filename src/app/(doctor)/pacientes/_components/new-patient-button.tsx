"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  NewPatientModal,
  type CreatedResult,
} from "./new-patient-modal";
import { InviteShareModal } from "./invite-share-modal";

interface Props {
  doctorName: string;
  doctorSpecialty: string;
}

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

export function NewPatientButton({ doctorName, doctorSpecialty }: Props) {
  const t = useTranslations("patient-drafts.list");
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [shareData, setShareData] = useState<CreatedResult | null>(null);
  const [createdName, setCreatedName] = useState("");
  const [phoneSent, setPhoneSent] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState<string | null>(null);

  // Atalho global: tecla "n" abre modal (quando não há input focado)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "n" && e.key !== "N") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;
      if (createOpen || shareData) return;
      e.preventDefault();
      setCreateOpen(true);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [createOpen, shareData]);

  function handleCreated(
    result: CreatedResult,
    name: string,
    phone: string | null,
    email: string | null,
  ) {
    setCreatedName(name);
    setPhoneSent(phone);
    setEmailSent(email);
    setShareData(result);
    setCreateOpen(false);
    router.refresh();
  }

  return (
    <>
      <button
        onClick={() => setCreateOpen(true)}
        className="apex-cta-pill apex-cta-pill-primary"
      >
        <Plus size={15} strokeWidth={2.5} />
        <span>{t("new_patient_btn")}</span>
        <kbd className="hidden md:inline-flex items-center justify-center text-[10px] font-mono font-bold bg-app-bg/15 px-1.5 py-0.5 rounded border border-app-bg/20 ml-1">
          N
        </kbd>
      </button>

      <NewPatientModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
      />

      {shareData && (
        <InviteShareModal
          open={true}
          patientId={shareData.patient_id}
          patientName={createdName}
          inviteUrl={shareData.invite_url}
          patientPhone={phoneSent}
          patientEmail={emailSent}
          doctorName={doctorName}
          doctorSpecialty={doctorSpecialty}
          onClose={() => setShareData(null)}
        />
      )}
    </>
  );
}
