"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PasswordStrengthMeter } from "@/components/auth/password-strength-meter";
import { checkPasswordBeforeSubmit } from "@/lib/security/password-policy-client";
import { PASSWORD_MIN_LENGTH } from "@/lib/security/password-strength";

interface Props {
  token: string;
}

function GoogleIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.79 2.71v2.26h2.9c1.7-1.56 2.69-3.87 2.69-6.61z"
        fill="#4285F4"
      />
      <path
        d="M9 18c2.43 0 4.47-.81 5.96-2.18l-2.9-2.26c-.8.54-1.83.86-3.06.86a5.36 5.36 0 0 1-5.04-3.71H.95v2.33A8.99 8.99 0 0 0 9 18z"
        fill="#34A853"
      />
      <path
        d="M3.96 10.71A5.39 5.39 0 0 1 3.68 9c0-.59.1-1.16.28-1.71V4.96H.95A8.99 8.99 0 0 0 0 9c0 1.45.35 2.83.95 4.04l3.01-2.33z"
        fill="#FBBC05"
      />
      <path
        d="M9 3.58c1.32 0 2.51.45 3.45 1.34l2.58-2.58A8.99 8.99 0 0 0 9 0 8.99 8.99 0 0 0 .95 4.96l3.01 2.33A5.36 5.36 0 0 1 9 3.58z"
        fill="#EA4335"
      />
    </svg>
  );
}

export function ClaimForm({ token }: Props) {
  const t = useTranslations("invitations.landing");
  const tClaim = useTranslations("invitations.claim");
  const tPassword = useTranslations("auth.signup.errors");
  const router = useRouter();

  const [expanded, setExpanded] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailExistsBlock, setEmailExistsBlock] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < PASSWORD_MIN_LENGTH) {
      setError(t("form_password_short"));
      return;
    }

    const passwordPolicy = await checkPasswordBeforeSubmit(password);
    if (!passwordPolicy.ok) {
      setError(tPassword(passwordPolicy.code ?? "password_check_failed"));
      return;
    }

    setSubmitting(true);
    const res = await fetch("/api/invitations/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, email, password }),
    });
    const json = await res.json();

    if (!res.ok) {
      setSubmitting(false);
      if (json.error === "email_exists") setEmailExistsBlock(true);
      else if (json.error === "user_already_linked")
        setError(tClaim("user_already_linked"));
      else setError(json.error ?? "Erro");
      return;
    }

    router.push("/hoje?welcome=1");
  }

  async function handleGoogle() {
    const supabase = createClient();
    const origin = window.location.origin;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/api/invitations/oauth-callback?token=${encodeURIComponent(token)}`,
      },
    });
  }

  if (emailExistsBlock) {
    return (
      <div className="bg-amber-500/5 border border-amber-500/30 rounded-card p-4">
        <p className="text-sm text-amber-500 font-semibold">
          {tClaim("email_exists_title")}
        </p>
        <p className="text-xs text-text-muted mt-1">
          {tClaim("email_exists_body")}
        </p>
        <button
          onClick={() =>
            router.push(`/login?next=${encodeURIComponent(`/i/${token}`)}`)
          }
          className="mt-3 px-4 py-2 text-xs font-semibold bg-amber-500 text-app-bg rounded-input"
        >
          {tClaim("email_exists_btn")}
        </button>
      </div>
    );
  }

  if (!expanded) {
    return (
      <div className="space-y-3">
        <button
          onClick={() => setExpanded(true)}
          className="w-full px-5 py-3.5 bg-brand-primary text-on-primary font-syne font-semibold text-sm rounded-input active:scale-[0.97]"
        >
          {t("primary_cta")}
        </button>
        <button
          onClick={handleGoogle}
          className="w-full px-5 py-3.5 bg-surface border border-[var(--color-border)] text-text-primary font-syne font-semibold text-sm rounded-input active:scale-[0.97] flex items-center justify-center gap-2"
        >
          <GoogleIcon /> {t("google_cta")}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={t("form_email")}
        className="w-full bg-app-bg2 border border-[var(--color-border)] rounded-input px-4 py-3.5 text-sm"
      />
      <div className="relative">
        <input
          type={showPwd ? "text" : "password"}
          required
          minLength={PASSWORD_MIN_LENGTH}
          autoComplete="new-password"
          aria-describedby="invite-password-strength"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t("form_password")}
          className="w-full bg-app-bg2 border border-[var(--color-border)] rounded-input px-4 py-3.5 pr-11 text-sm"
        />
        <button
          type="button"
          onClick={() => setShowPwd(!showPwd)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted"
          aria-label={showPwd ? "Hide password" : "Show password"}
        >
          {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
      <PasswordStrengthMeter id="invite-password-strength" password={password} />
      {error && <p className="text-xs text-[#EF4444] font-medium">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="w-full px-5 py-3.5 bg-brand-primary text-on-primary font-syne font-semibold text-sm rounded-input disabled:opacity-50"
      >
        {submitting ? "..." : t("form_submit")}
      </button>
    </form>
  );
}
