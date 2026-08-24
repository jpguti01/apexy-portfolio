"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  Copy,
  Mail,
  MessageCircle,
  Sparkles,
  X,
} from "lucide-react";
import { buildWhatsappShareUrl } from "@/lib/invitations/templates";

interface Props {
  open: boolean;
  patientId: string;
  patientName: string;
  inviteUrl: string;
  patientPhone: string | null;
  patientEmail: string | null;
  doctorName: string;
  doctorSpecialty: string;
  onClose: () => void;
}

export function InviteShareModal(props: Props) {
  const { open, onClose } = props;
  const t = useTranslations("patient-drafts.banner");
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [emailSending, setEmailSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function copyLink() {
    await navigator.clipboard.writeText(props.inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function openWhatsapp() {
    if (!props.patientPhone) return;
    const url = buildWhatsappShareUrl({
      phone: props.patientPhone,
      patientName: props.patientName,
      doctorName: props.doctorName,
      specialty: props.doctorSpecialty,
      inviteUrl: props.inviteUrl,
    });
    window.open(url, "_blank");
  }

  async function sendEmail() {
    if (!props.patientEmail || emailSent) return;
    setEmailSending(true);
    const res = await fetch("/api/invitations/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patient_id: props.patientId,
        invite_url: props.inviteUrl,
        to_email: props.patientEmail,
      }),
    });
    setEmailSending(false);
    if (res.ok) setEmailSent(true);
  }

  function openPatient() {
    props.onClose();
    router.push(`/pacientes/${props.patientId}`);
    router.refresh();
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-md p-0 md:p-4"
        onClick={props.onClose}
      >
        <motion.div
          initial={{ y: 24, opacity: 0, scale: 0.98 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 24, opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative bg-surface border border-[var(--color-border)] rounded-t-card md:rounded-card w-full max-w-md p-6 md:p-7 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={props.onClose}
            className="absolute top-4 right-4 text-text-muted hover:text-text-primary transition-colors"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>

          {/* Hero */}
          <div className="text-center mb-6">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                delay: 0.1,
                duration: 0.4,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="w-14 h-14 bg-brand-primary/15 rounded-full flex items-center justify-center mx-auto mb-3.5 relative"
            >
              <Check className="text-brand-primary" size={26} strokeWidth={2.5} />
              <Sparkles
                size={12}
                className="absolute -top-1 -right-1 text-brand-primary"
              />
            </motion.div>
            <h2 className="font-syne font-bold text-text-primary text-lg">
              {props.patientName} pré-cadastrada
            </h2>
            <p className="text-xs text-text-muted mt-1.5 max-w-[280px] mx-auto">
              Compartilhe o link com ela. Ao clicar, ela cria conta em 30s e
              acessa o plano que você preparar.
            </p>
          </div>

          {/* Link */}
          <div className="mb-5">
            <p className="text-[10px] font-syne font-bold uppercase tracking-[0.18em] text-text-muted mb-2">
              Link de convite
            </p>
            <div className="bg-app-bg2 border border-[var(--color-border)] rounded-input px-3 py-2.5 flex items-center gap-2">
              <code className="text-xs text-text-primary truncate flex-1 font-mono">
                {props.inviteUrl}
              </code>
              <button
                onClick={copyLink}
                className="text-xs font-semibold px-2.5 py-1 bg-app-bg border border-[var(--color-border)] rounded transition-all hover:border-brand-primary flex items-center gap-1"
                aria-label={t("btn_copy")}
              >
                {copied ? (
                  <>
                    <Check size={12} className="text-brand-primary" />
                    <span className="text-brand-primary">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy size={12} />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Share buttons */}
          <div className="space-y-2">
            {props.patientPhone && (
              <button
                onClick={openWhatsapp}
                className="w-full px-4 py-3 bg-[#25D366]/10 border border-[#25D366]/30 text-[#25D366] rounded-input text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#25D366]/15 transition-colors active:scale-[0.98]"
              >
                <MessageCircle size={15} />
                Enviar pelo WhatsApp
              </button>
            )}
            {props.patientEmail && (
              <button
                onClick={sendEmail}
                disabled={emailSending || emailSent}
                className="w-full px-4 py-3 bg-surface border border-[var(--color-border)] text-text-primary rounded-input text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 hover:border-[var(--color-border-mid)] transition-colors active:scale-[0.98]"
              >
                {emailSent ? (
                  <Check size={15} className="text-brand-primary" />
                ) : (
                  <Mail size={15} />
                )}
                {emailSending
                  ? "Enviando…"
                  : emailSent
                    ? "Email enviado"
                    : "Enviar por email"}
              </button>
            )}
            <button
              onClick={openPatient}
              className="w-full px-4 py-2.5 text-text-muted text-sm hover:text-text-primary transition-colors"
            >
              Abrir ficha do paciente →
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
