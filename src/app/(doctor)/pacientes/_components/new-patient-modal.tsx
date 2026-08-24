"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, AlertCircle } from "lucide-react";
import { isValidCpf, maskCpf, unmaskCpf } from "@/lib/cpf";

export type CreatedResult = {
  patient_id: string;
  invite_url: string;
  expires_at: string;
};

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (
    result: CreatedResult,
    name: string,
    phone: string | null,
    email: string | null,
  ) => void;
}

function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : "";
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10)
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function NewPatientModal({ open, onClose, onCreated }: Props) {
  const t = useTranslations("patient-drafts.modal_create");
  const router = useRouter();
  const nameRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [rg, setRg] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [goal, setGoal] = useState("");
  const [observations, setObservations] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const cpfClean = unmaskCpf(cpf);
  const cpfValid = cpfClean.length === 11 && isValidCpf(cpf);
  const cpfTouched = cpfClean.length > 0;
  const hasInviteChannel = phone.trim().length > 0 || email.trim().length > 0;
  const canSubmit =
    name.trim().length >= 2 && cpfValid && hasInviteChannel && !submitting;

  function reset() {
    setName("");
    setCpf("");
    setPhone("");
    setEmail("");
    setRg("");
    setBirthDate("");
    setGoal("");
    setObservations("");
    setError(null);
    setSubmitting(false);
  }

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => nameRef.current?.focus(), 60);
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(id);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!canSubmit) return;

    setSubmitting(true);
    const res = await fetch("/api/patient-drafts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        cpf: cpfClean,
        phone: phone.trim() || null,
        email: email.trim() || null,
        rg: rg.trim() || null,
        birth_date: birthDate || null,
        goal: goal.trim() || null,
        observations: observations.trim() || null,
      }),
    });
    const json = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      if (json.error === "cpf_already_active")
        setError(t("error_cpf_already_active"));
      else if (json.error === "cpf_drafted_by_other")
        setError(t("error_cpf_drafted_by_other"));
      else if (json.error === "quota_exceeded")
        setError(t("error_quota_exceeded", { limit: json.limit }));
      else setError(json.error ?? "Erro");
      return;
    }

    if (json.already_yours) {
      onClose();
      reset();
      router.push(`/pacientes/${json.patient_id}`);
      return;
    }

    onCreated(
      {
        patient_id: json.patient_id,
        invite_url: json.invite_url,
        expires_at: json.expires_at,
      },
      name.trim(),
      phone.trim() || null,
      email.trim() || null,
    );
    reset();
  }

  const inputCls =
    "w-full bg-app-bg2 border border-[var(--color-border)] rounded-input px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none transition-colors focus:border-brand-primary";
  const labelCls = "text-xs font-medium text-text-muted block mb-1.5";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-md p-0 md:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-surface border border-[var(--color-border)] rounded-t-card md:rounded-card w-full max-w-lg max-h-[92vh] md:max-h-[85vh] overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border)]">
              <div>
                <h2 className="font-syne font-bold text-text-primary text-base">
                  {t("title")}
                </h2>
                <p className="text-xs text-text-muted mt-0.5">
                  Pré-cadastre o paciente. Ele recebe um link e ativa a conta em 30s.
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-text-muted hover:text-text-primary transition-colors"
                aria-label={t("cancel")}
              >
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto px-6 py-5 space-y-6"
            >
              {/* Required */}
              <section>
                <p className="text-[10px] font-syne font-bold uppercase tracking-[0.18em] text-brand-primary mb-3">
                  {t("section_required")}
                </p>
                <div className="space-y-3">
                  <div>
                    <label className={labelCls}>{t("name_label")}</label>
                    <input
                      ref={nameRef}
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={inputCls}
                      placeholder="Maria Silva"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t("cpf_label")}</label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        maxLength={14}
                        value={cpf}
                        onChange={(e) => setCpf(maskCpf(e.target.value))}
                        className={`${inputCls} pr-10 ${cpfTouched && !cpfValid ? "border-[#EF4444] focus:border-[#EF4444]" : ""} ${cpfValid ? "border-brand-primary/60" : ""}`}
                        placeholder="000.000.000-00"
                      />
                      {cpfValid && (
                        <Check
                          size={16}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-primary"
                        />
                      )}
                      {cpfTouched && !cpfValid && (
                        <AlertCircle
                          size={16}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#EF4444]"
                        />
                      )}
                    </div>
                    {cpfTouched && !cpfValid && (
                      <p className="text-[11px] text-[#EF4444] mt-1.5">
                        {t("cpf_invalid")}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Invite channel */}
              <section>
                <p className="text-[10px] font-syne font-bold uppercase tracking-[0.18em] text-text-muted mb-3">
                  {t("section_invite")}
                </p>
                <div className="space-y-3">
                  <div>
                    <label className={labelCls}>{t("phone_label")}</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(maskPhone(e.target.value))}
                      placeholder="(11) 98765-4321"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t("email_label")}</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="maria@email.com"
                      className={inputCls}
                    />
                  </div>
                  {!hasInviteChannel && (
                    <p className="text-[11px] text-text-muted">
                      {t("error_need_invite_channel")}
                    </p>
                  )}
                </div>
              </section>

              {/* Optional */}
              <section>
                <p className="text-[10px] font-syne font-bold uppercase tracking-[0.18em] text-text-muted mb-3">
                  {t("section_optional")}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>{t("rg_label")}</label>
                    <input
                      type="text"
                      value={rg}
                      onChange={(e) => setRg(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t("birth_date_label")}</label>
                    <input
                      type="date"
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div className="mt-3">
                  <label className={labelCls}>{t("goal_label")}</label>
                  <input
                    type="text"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    placeholder="Ex.: Emagrecer 8kg, hipertrofia"
                    className={inputCls}
                  />
                </div>
                <div className="mt-3">
                  <label className={labelCls}>{t("observations_label")}</label>
                  <textarea
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                    rows={3}
                    placeholder="Alergias, condições, preferências…"
                    className={`${inputCls} resize-none`}
                  />
                </div>
              </section>

              {error && (
                <div className="rounded-input bg-[#EF4444]/8 border border-[#EF4444]/30 px-3.5 py-2.5">
                  <p className="text-xs text-[#EF4444] font-medium">{error}</p>
                </div>
              )}
            </form>

            {/* Footer */}
            <div className="flex items-center gap-3 px-6 py-4 border-t border-[var(--color-border)] bg-app-bg2/40">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 text-sm text-text-muted border border-[var(--color-border)] rounded-input hover:text-text-primary hover:border-[var(--color-border-mid)] transition-colors"
              >
                {t("cancel")}
              </button>
              <button
                type="submit"
                onClick={handleSubmit}
                disabled={!canSubmit}
                className="flex-1 px-4 py-2.5 text-sm font-semibold bg-brand-primary text-on-primary rounded-input disabled:opacity-40 disabled:cursor-not-allowed transition-opacity active:scale-[0.97]"
              >
                {submitting ? "Criando…" : t("submit")}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
