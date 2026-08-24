"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { isValidCpf, maskCpf } from "@/lib/cpf";

type CompletionKind = "user" | "doctor";

type Props = {
  kind: CompletionKind;
  initialName: string;
  initialEmail: string;
  initialAvatarUrl: string | null;
  initialCpf: string;
  initialPhone: string;
  initialSpecialty: string;
  initialRegistrationNumber: string;
};

const SPECIALTIES = [
  { value: "nutricionista", regLabel: "CRN" },
  { value: "personal_trainer", regLabel: "CREF" },
  { value: "medico", regLabel: "CRM" },
  { value: "psicologo", regLabel: "CRP" },
  { value: "fisioterapeuta", regLabel: "CREFITO" },
] as const;

const CREDENTIAL_FREE_PATIENT_LIMIT = 3;
const CREDENTIAL_REQUIRED_FROM_PATIENT = CREDENTIAL_FREE_PATIENT_LIMIT + 1;

export function OAuthCompleteForm({
  kind,
  initialName,
  initialEmail,
  initialAvatarUrl,
  initialCpf,
  initialPhone,
  initialSpecialty,
  initialRegistrationNumber,
}: Props) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [cpf, setCpf] = useState(maskCpf(initialCpf));
  const [phone, setPhone] = useState(initialPhone);
  const [specialty, setSpecialty] = useState(initialSpecialty);
  const [registrationNumber, setRegistrationNumber] = useState(initialRegistrationNumber);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDoctor = kind === "doctor";
  const currentSpecialty = SPECIALTIES.find((item) => item.value === specialty);
  const regLabel = currentSpecialty?.regLabel ?? t("signup.registration_default_label");

  const inputCls = "w-full bg-app-bg2 border px-4 py-3.5 text-sm text-text-primary placeholder:text-text-muted outline-none transition-all duration-200 rounded-[var(--radius-input)]";
  const inputStyle = { borderColor: "rgba(255,255,255,0.08)" };
  const inputFocus = {
    onFocus: (event: React.FocusEvent<HTMLInputElement>) => {
      event.target.style.borderColor = "rgba(212,245,106,0.6)";
      event.target.style.boxShadow = "0 0 0 2px rgba(212,245,106,0.1)";
    },
    onBlur: (event: React.FocusEvent<HTMLInputElement>) => {
      event.target.style.borderColor = "rgba(255,255,255,0.08)";
      event.target.style.boxShadow = "none";
    },
  };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError(t("signup.errors.name_required"));
      return;
    }

    if (!isDoctor && !isValidCpf(cpf)) {
      setError(cpf.trim() ? t("signup.errors.cpf_invalid") : t("signup.errors.cpf_required"));
      return;
    }

    if (isDoctor && (!phone.trim() || !specialty)) {
      setError(t("signup.errors.doctor_fields_required"));
      return;
    }

    setLoading(true);
    try {
      const payload = isDoctor
        ? {
            kind,
            name: name.trim(),
            phone: phone.trim(),
            specialty,
            registration_number: registrationNumber.trim() || null,
          }
        : {
            kind,
            name: name.trim(),
            cpf,
          };

      const response = await fetch("/api/auth/oauth-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        next?: string;
        code?: string;
        error?: string;
      };

      if (!response.ok || !json.ok) {
        if (json.code === "cpf_duplicate") setError(t("signup.errors.cpf_duplicate"));
        else if (json.code === "cpf_invalid") setError(t("signup.errors.cpf_invalid"));
        else if (json.code === "doctor_fields_required") setError(t("signup.errors.doctor_fields_required"));
        else setError(json.error ?? t("signup.errors.register_failed"));
        setLoading(false);
        return;
      }

      router.replace(json.next ?? (isDoctor ? "/signup-pro" : "/"));
      router.refresh();
    } catch {
      setError(t("signup.errors.register_failed"));
      setLoading(false);
    }
  }

  return (
    <section className="w-full">
      <div className="mb-6">
        <h1 className="font-syne text-xl font-bold text-text-primary">
          {t("oauth_complete.title")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-text-muted">
          {isDoctor ? t("oauth_complete.subtitle_doctor") : t("oauth_complete.subtitle_user")}
        </p>
      </div>

      <div
        className="mb-5 flex items-center gap-3 rounded-[var(--radius-card)] border px-4 py-3"
        style={{ borderColor: "rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.025)" }}
      >
        {initialAvatarUrl ? (

          <img
            src={initialAvatarUrl}
            alt=""
            className="h-11 w-11 shrink-0 rounded-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-primary/10 font-syne text-sm font-semibold text-brand-primary">
            {name.trim().slice(0, 1).toUpperCase() || "A"}
          </div>
        )}
        <div className="min-w-0">
          <p className="font-syne text-[10px] font-semibold uppercase tracking-[0.16em] text-text-muted">
            {t("oauth_complete.provider_badge")}
          </p>
          <p className="truncate text-sm font-medium text-text-primary">{initialEmail}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          placeholder={t("signup.name_placeholder")}
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          className={inputCls}
          style={inputStyle}
          {...inputFocus}
        />

        {!isDoctor ? (
          <input
            type="text"
            inputMode="numeric"
            placeholder={t("signup.cpf_placeholder")}
            value={cpf}
            onChange={(event) => setCpf(maskCpf(event.target.value))}
            required
            maxLength={14}
            className={inputCls}
            style={inputStyle}
            {...inputFocus}
          />
        ) : (
          <>
            <input
              type="tel"
              placeholder={t("signup.phone_placeholder")}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              required
              className={inputCls}
              style={inputStyle}
              {...inputFocus}
            />
            <div>
              <p className="mb-2 font-syne text-[10px] font-medium uppercase tracking-[0.16em] text-text-muted">
                {t("signup.specialty_label")}
              </p>
              <div className="flex flex-wrap gap-2">
                {SPECIALTIES.map((item) => {
                  const active = specialty === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setSpecialty(item.value)}
                      className="px-3.5 py-2 text-xs font-medium transition-all duration-200 active:scale-[0.96]"
                      style={{
                        borderRadius: "999px",
                        background: active ? "#d4f56a" : "var(--color-surface)",
                        border: active ? "1px solid transparent" : "1px solid rgba(255,255,255,0.08)",
                        color: active ? "var(--color-bg)" : "var(--color-muted)",
                      }}
                    >
                      {t(`signup.specialties.${item.value}`)}
                    </button>
                  );
                })}
              </div>
            </div>
            <input
              type="text"
              placeholder={t("signup.registration_placeholder_optional", { label: regLabel })}
              value={registrationNumber}
              onChange={(event) => setRegistrationNumber(event.target.value)}
              className={inputCls}
              style={inputStyle}
              {...inputFocus}
            />
            <div
              className="rounded-[var(--radius-card)] border px-4 py-3"
              style={{
                background: "rgba(212,245,106,0.06)",
                borderColor: "rgba(212,245,106,0.22)",
              }}
            >
              <p className="font-syne text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: "#d4f56a" }}>
                {t("signup.credential_notice_title")}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-text-muted">
                {t("signup.credential_notice_body", {
                  limit: CREDENTIAL_FREE_PATIENT_LIMIT,
                  next: CREDENTIAL_REQUIRED_FROM_PATIENT,
                })}
              </p>
            </div>
          </>
        )}

        {error && <p className="text-xs font-medium" style={{ color: "var(--color-danger)" }}>{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 font-syne text-sm font-semibold text-app-bg transition-all duration-200 active:scale-[0.97] disabled:opacity-50"
          style={{ background: "#d4f56a", borderRadius: "var(--radius-input)" }}
        >
          {loading ? t("oauth_complete.saving") : t("oauth_complete.submit")}
        </button>
      </form>
    </section>
  );
}
