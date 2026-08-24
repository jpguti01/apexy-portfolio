"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronRight,
  Eye,
  EyeOff,
  LoaderCircle,
  MailCheck,
  RefreshCw,
  Shield,
  Stethoscope,
  User,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { SplashScreen } from "./_components/splash-screen";
import { OnboardingCarousel } from "./_components/onboarding-carousel";
import { ApexySymbol } from "@/components/brand/apexy-logo";
import { PasswordStrengthMeter, type PasswordStrengthCopy } from "@/components/auth/password-strength-meter";
import { isValidCpf, maskCpf, unmaskCpf } from "@/lib/cpf";
import { checkPasswordBeforeSubmit } from "@/lib/security/password-policy-client";
import { PASSWORD_MIN_LENGTH } from "@/lib/security/password-strength";
import {
  AUTH_CONFIRM_CHANNEL,
  AUTH_CONFIRM_EVENT_KEY,
  PENDING_CONFIRM_KEY,
  buildConfirmationCompletionPath,
  createConfirmationFlowId,
  isAuthConfirmationEvent,
  isPendingConfirmation,
  type PendingEmailConfirmation,
} from "@/lib/auth/confirmation-flow";

type AppState = "splash" | "carousel" | "select" | "login" | "signup" | "forgot";
type Portal = "patient" | "doctor" | "admin" | null;
type SignupKind = "user" | "doctor";
type OAuthProvider = "google" | "linkedin_oidc" | "facebook";

type PortalEntry = {
  id: Portal;
  labelKey: "portals.patient.label" | "portals.doctor.label" | "portals.admin.label";
  subKey?: "portals.patient.sub" | "portals.doctor.sub";
  icon: typeof User;
  gradient: boolean;
};

const portals: PortalEntry[] = [
  { id: "patient", labelKey: "portals.patient.label", subKey: "portals.patient.sub", icon: User, gradient: true },
  { id: "doctor", labelKey: "portals.doctor.label", subKey: "portals.doctor.sub", icon: Stethoscope, gradient: false },
];

const secondaryLinks = [{ id: "admin" as Portal, labelKey: "portals.admin.label" as const, icon: Shield }];

const signupOptions = [
  {
    id: "user",
    labelKey: "signup.account_types.user.label",
    subKey: "signup.account_types.user.sub",
    image: "/auth/signup-user.webp",
  },
  {
    id: "doctor",
    labelKey: "signup.account_types.doctor.label",
    subKey: "signup.account_types.doctor.sub",
    image: "/auth/signup-specialist.webp",
  },
] as const;

const SPECIALTIES = [
  { value: "nutricionista", regLabel: "CRN" },
  { value: "personal_trainer", regLabel: "CREF" },
  { value: "medico", regLabel: "CRM" },
  { value: "psicologo", regLabel: "CRP" },
  { value: "fisioterapeuta", regLabel: "CREFITO" },
] as const;

type SpecialtyValue = (typeof SPECIALTIES)[number]["value"];

const CREDENTIAL_FREE_PATIENT_LIMIT = 3;
const CREDENTIAL_REQUIRED_FROM_PATIENT = CREDENTIAL_FREE_PATIENT_LIMIT + 1;

const oauthOptions = [
  { provider: "google", labelKey: "signup.oauth_buttons.google", ariaKey: "signup.oauth_aria.google", Icon: GoogleMark },
  { provider: "linkedin_oidc", labelKey: "signup.oauth_buttons.linkedin", ariaKey: "signup.oauth_aria.linkedin", Icon: LinkedInMark },
  { provider: "facebook", labelKey: "signup.oauth_buttons.facebook", ariaKey: "signup.oauth_aria.facebook", Icon: FacebookMark },
] as const satisfies ReadonlyArray<{
  provider: OAuthProvider;
  labelKey: string;
  ariaKey: string;
  Icon: () => React.ReactNode;
}>;

export default function LoginPage() {
  const router = useRouter();
  const t = useTranslations("auth");
  const [appState, setAppState] = useState<AppState>("splash");
  const [selected, setSelected] = useState<Portal>(null);
  const [signupKind, setSignupKind] = useState<SignupKind>("user");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [phone, setPhone] = useState("");
  const [cpf, setCpf] = useState("");
  const [specialty, setSpecialty] = useState<SpecialtyValue | "">("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pendingConfirmRedirect, setPendingConfirmRedirect] = useState<string | null>(null);
  const [pendingConfirmFlowId, setPendingConfirmFlowId] = useState<string | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendSent, setResendSent] = useState(false);

  const currentSpecialty = SPECIALTIES.find((s) => s.value === specialty);
  const regLabel = currentSpecialty ? currentSpecialty.regLabel : t("signup.registration_default_label");
  const handleSplashComplete = useCallback(() => setAppState("carousel"), []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get("error");
    if (!oauthError?.startsWith("oauth_")) return;

    const kindParam = params.get("kind");
    const nextKind: SignupKind = kindParam === "doctor" ? "doctor" : "user";
    setSignupKind(nextKind);
    setSelected(nextKind === "doctor" ? "doctor" : "patient");
    setAppState("signup");
    setError(t(`signup.errors.${oauthError}`));
    window.history.replaceState(null, "", window.location.pathname);
  }, [t]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(PENDING_CONFIRM_KEY);
      if (!raw) return;
      const pending: unknown = JSON.parse(raw);
      if (!isPendingConfirmation(pending)) {
        sessionStorage.removeItem(PENDING_CONFIRM_KEY);
        return;
      }

      setSignupKind(pending.kind);
      setSelected(pending.kind === "doctor" ? "doctor" : "patient");
      setEmail(pending.email);
      setPendingConfirmRedirect(pending.next);
      setPendingConfirmFlowId(pending.flowId);
      setSuccessMsg(
        pending.kind === "doctor"
          ? t("signup.success_doctor")
          : t("signup.success_user"),
      );
      setAppState("signup");
    } catch {
      sessionStorage.removeItem(PENDING_CONFIRM_KEY);
    }
  }, [t]);

  function resetForm() {
    try {
      sessionStorage.removeItem(PENDING_CONFIRM_KEY);
    } catch {
      // Session storage may be unavailable in strict privacy modes.
    }
    setError(null); setSuccessMsg(null);
    setPendingConfirmRedirect(null);
    setPendingConfirmFlowId(null);
    setResendLoading(false); setResendSent(false);
    setName(""); setEmail(""); setPassword(""); setConfirmPassword("");
    setShowPassword(false); setShowConfirmPassword(false);
    setPhone(""); setCpf(""); setSpecialty(""); setRegistrationNumber("");
  }

  function handleLoginClick() { resetForm(); setSelected(null); setAppState("select"); }
  function startSignup(kind: SignupKind) {
    resetForm();
    setSignupKind(kind);
    setSelected(kind === "doctor" ? "doctor" : "patient");
    setAppState("signup");
  }
  function handleSignupClick() { startSignup("user"); }
  function selectPortal(portal: Portal) { setSelected(portal); resetForm(); setAppState("login"); }

  useEffect(() => {
    if (!pendingConfirmRedirect || !pendingConfirmFlowId) return;

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let channel: BroadcastChannel | null = null;

    const clearPendingTimeout = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = null;
    };

    const scheduleCheck = () => {
      clearPendingTimeout();
      timeoutId = setTimeout(checkSession, 2000);
    };

    const checkSession = async () => {
      try {
        const res = await fetch("/api/me", {
          cache: "no-store",
          redirect: "manual",
        });
        if (!cancelled && res.ok) {
          try {
            sessionStorage.removeItem(PENDING_CONFIRM_KEY);
          } catch {
            // Navigation still succeeds when storage is blocked.
          }
          window.location.replace(pendingConfirmRedirect);
          return;
        }
      } catch {
        // Keep polling while the confirmation tab is still pending.
      }

      if (!cancelled) scheduleCheck();
    };

    const handleFocus = () => {
      void checkSession();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") void checkSession();
    };
    const handleConfirmationEvent = (value: unknown) => {
      if (!isAuthConfirmationEvent(value) || value.flowId !== pendingConfirmFlowId) return;
      void checkSession();
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== AUTH_CONFIRM_EVENT_KEY || !event.newValue) return;
      try {
        handleConfirmationEvent(JSON.parse(event.newValue));
      } catch {
        // Ignore malformed events from stale browser storage.
      }
    };

    try {
      channel = new BroadcastChannel(AUTH_CONFIRM_CHANNEL);
      channel.addEventListener("message", (event) => handleConfirmationEvent(event.data));
    } catch {
      channel = null;
    }

    void checkSession();
    window.addEventListener("focus", handleFocus);
    window.addEventListener("storage", handleStorage);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      clearPendingTimeout();
      channel?.close();
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("storage", handleStorage);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [pendingConfirmFlowId, pendingConfirmRedirect]);

  async function handleResendConfirmation() {
    if (!pendingConfirmRedirect || !pendingConfirmFlowId || !email.trim()) return;
    setResendLoading(true);
    setResendSent(false);
    setError(null);

    const completionPath = buildConfirmationCompletionPath(
      pendingConfirmRedirect,
      pendingConfirmFlowId,
    );
    const supabase = createClient();
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: {
        emailRedirectTo: new URL(completionPath, window.location.origin).toString(),
      },
    });

    if (resendError) {
      setError(t("signup.errors.resend_failed"));
    } else {
      setResendSent(true);
    }
    setResendLoading(false);
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null); setSuccessMsg(null);
    if (!email.trim()) { setError(t("forgot.errors.email_required")); setLoading(false); return; }

    const supabase = createClient();
    const redirectTo = `${window.location.origin}/redefinir-senha`;
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (resetError) { setError(t("forgot.errors.send_failed")); setLoading(false); return; }

    setSuccessMsg(t("forgot.success"));
    setLoading(false);
  }

  async function handleOAuthSignup(provider: OAuthProvider) {
    setError(null);
    setSuccessMsg(null);

    setLoading(true);
    try {
      const cpfDigits = unmaskCpf(cpf);
      const draftPayload = signupKind === "doctor"
        ? {
            kind: "doctor" as const,
            name: name.trim(),
            phone: phone.trim() || null,
            specialty: specialty || null,
            registration_number: registrationNumber.trim() || null,
          }
        : {
            kind: "user" as const,
            name: name.trim(),
            cpf: cpfDigits && isValidCpf(cpfDigits) ? cpfDigits : null,
          };

      const draftRes = await fetch("/api/auth/oauth-signup-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draftPayload),
      });

      if (!draftRes.ok) {
        const json = (await draftRes.json().catch(() => ({}))) as { code?: string; error?: string };
        setError(json.code ? t(`signup.errors.${json.code}`) : json.error ?? t("signup.errors.oauth_failed"));
        setLoading(false);
        return;
      }

      const supabase = createClient();
      const { data: oauthData, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/api/auth/oauth-callback`,
          skipBrowserRedirect: provider === "linkedin_oidc",
        },
      });

      if (oauthError) {
        setError(t("signup.errors.oauth_unavailable"));
        setLoading(false);
        return;
      }

      if (provider === "linkedin_oidc") {
        if (!oauthData.url) {
          setError(t("signup.errors.oauth_failed"));
          setLoading(false);
          return;
        }

        const urlRes = await fetch("/api/auth/oauth-provider-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ provider, url: oauthData.url }),
        });
        const json = (await urlRes.json().catch(() => ({}))) as { url?: string; error?: string };
        if (!urlRes.ok || !json.url) {
          setError(json.error ?? t("signup.errors.oauth_failed"));
          setLoading(false);
          return;
        }

        window.location.assign(json.url);
      }
    } catch {
      setError(t("signup.errors.oauth_failed"));
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);

    const supabase = createClient();
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError || !data.user) { setError(t("login.errors.invalid_credentials")); setLoading(false); return; }

    const { data: profile } = await supabase.from("profiles").select("role").eq("user_id", data.user.id).single();
    if (!profile) { await supabase.auth.signOut(); setError(t("login.errors.no_profile")); setLoading(false); return; }

    if (profile.role !== selected) {
      await supabase.auth.signOut();
      const role = profile.role as "patient" | "doctor" | "admin";
      const portalLabelKeys = {
        patient: "portals.patient.label",
        doctor: "portals.doctor.label",
        admin: "portals.admin.label",
      } as const;
      const roleKey = `login.roles.${role}` as const;
      const correct = role in portalLabelKeys ? t(portalLabelKeys[role]) : null;
      setError(correct
        ? t("login.errors.wrong_portal", { role: t(roleKey), correctPortal: correct })
        : t("login.errors.no_permission"));
      setLoading(false); return;
    }

    router.replace("/");
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null); setSuccessMsg(null);

    if (password !== confirmPassword) { setError(t("signup.errors.passwords_dont_match")); setLoading(false); return; }
    const passwordPolicy = await checkPasswordBeforeSubmit(password);
    if (!passwordPolicy.ok) {
      const code = passwordPolicy.code ?? "password_check_failed";
      setError(t(`signup.errors.${code}`));
      setLoading(false);
      return;
    }

    const isDoctor = signupKind === "doctor";
    if (isDoctor && (!phone.trim() || !specialty)) {
      setError(t("signup.errors.doctor_fields_required"));
      setLoading(false); return;
    }

    // CPF é obrigatório para paciente (anti-fraude: 1 CPF = 1 conta)
    if (!isDoctor) {
      if (!cpf.trim()) { setError(t("signup.errors.cpf_required")); setLoading(false); return; }
      if (!isValidCpf(cpf)) { setError(t("signup.errors.cpf_invalid")); setLoading(false); return; }
    }

    const supabase = createClient();
    const nextAfterConfirm = isDoctor ? "/signup-pro" : "/";
    const confirmationFlowId = createConfirmationFlowId();
    const completionPath = buildConfirmationCompletionPath(
      nextAfterConfirm,
      confirmationFlowId,
    );
    const emailRedirectTo = new URL(completionPath, window.location.origin).toString();
    const signupMetadata = isDoctor
      ? {
          full_name: name,
          account_kind: signupKind,
          phone: phone.trim(),
          specialty,
          registration_number: registrationNumber.trim() || null,
        }
      : {
          full_name: name,
          account_kind: signupKind,
          cpf: unmaskCpf(cpf),
        };
    const { data, error: signupError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: signupMetadata, emailRedirectTo },
    });
    if (signupError) { setError(t("signup.errors.signup_failed")); setLoading(false); return; }

    if (data.user && data.session) {
      const payload = isDoctor
        ? { name, role: "doctor" as const, phone, specialty, registration_number: registrationNumber.trim() || null }
        : {
            name,
            role: "patient" as const,
            cpf: unmaskCpf(cpf),
            account_kind: signupKind,
          };
      const res = await fetch("/api/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
        if (j.code === "duplicate_cpf") {
          setError(t("signup.errors.cpf_duplicate"));
        } else {
          setError(j.error ?? t("signup.errors.register_failed"));
        }
        setLoading(false); return;
      }
    }

    setLoading(false);
    if (data.session) {
      // Doctors land on the 5-step pro onboarding; patients use the existing
      // /onboarding flow (the patient layout handles redirect when they arrive
      // at "/" without onboarding_completed_at).
      router.replace(isDoctor ? "/signup-pro" : "/");
      return;
    }

    const pending: PendingEmailConfirmation = {
      flowId: confirmationFlowId,
      next: nextAfterConfirm,
      email: email.trim(),
      kind: signupKind,
      createdAt: Date.now(),
    };
    try {
      sessionStorage.setItem(PENDING_CONFIRM_KEY, JSON.stringify(pending));
    } catch {
      // Live polling still works for the current page without persistence.
    }
    setPendingConfirmRedirect(nextAfterConfirm);
    setPendingConfirmFlowId(confirmationFlowId);
    setSuccessMsg(
      isDoctor
        ? t("signup.success_doctor")
        : t("signup.success_user"),
    );
  }

  if (appState === "splash") return <SplashScreen onComplete={handleSplashComplete} />;
  if (appState === "carousel") return <OnboardingCarousel onLogin={handleLoginClick} onSignup={handleSignupClick} />;

  const inputCls = "w-full bg-app-bg2 border px-4 py-3.5 text-sm text-text-primary placeholder:text-text-muted outline-none transition-all duration-200 rounded-[var(--radius-input)]";
  const passwordToggleCls = "absolute right-2.5 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-transparent bg-transparent p-0 text-text-muted transition-colors hover:bg-white/5 hover:text-text-primary focus-visible:border-brand-primary/35 focus-visible:bg-brand-primary/10 focus-visible:text-brand-primary focus-visible:shadow-none";
  const inputStyle = { borderColor: "rgba(255,255,255,0.08)" };
  const inputFocus = {
    onFocus: (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = "rgba(212,245,106,0.6)"; e.target.style.boxShadow = "0 0 0 2px rgba(212,245,106,0.1)"; },
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; e.target.style.boxShadow = "none"; },
  };

  const isDoctorSignup = appState === "signup" && signupKind === "doctor";
  const signupTitle =
    signupKind === "doctor"
      ? t("signup.titles.doctor")
      : t("signup.titles.user");
  const signupSubtitle =
    signupKind === "doctor"
      ? t("signup.subtitles.doctor")
      : t("signup.subtitles.user");
  const signupSubmit =
    signupKind === "doctor"
      ? t("signup.submit_doctor")
      : t("signup.submit_user");
  const passwordStrengthCopy: PasswordStrengthCopy = {
    title: t("signup.password_strength.title"),
    levelLabel: t("signup.password_strength.level_label"),
    breachNote: t("signup.password_strength.breach_note"),
    levels: {
      empty: t("signup.password_strength.levels.empty"),
      very_weak: t("signup.password_strength.levels.very_weak"),
      weak: t("signup.password_strength.levels.weak"),
      fair: t("signup.password_strength.levels.fair"),
      good: t("signup.password_strength.levels.good"),
      strong: t("signup.password_strength.levels.strong"),
      excellent: t("signup.password_strength.levels.excellent"),
    },
    requirements: {
      min_length: t("signup.password_strength.requirements.min_length", { min: PASSWORD_MIN_LENGTH }),
      lowercase: t("signup.password_strength.requirements.lowercase"),
      uppercase: t("signup.password_strength.requirements.uppercase"),
      number: t("signup.password_strength.requirements.number"),
      symbol: t("signup.password_strength.requirements.symbol"),
      uncommon: t("signup.password_strength.requirements.uncommon"),
    },
    confirm: {
      empty: t("signup.password_strength.confirm.empty"),
      match: t("signup.password_strength.confirm.match"),
      mismatch: t("signup.password_strength.confirm.mismatch"),
    },
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-12" style={{ background: "var(--color-bg)" }}>
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} className="flex flex-col items-center mb-14">
        <ApexySymbol size={80} priority />
        <p className="text-text-muted mt-4 font-syne font-medium uppercase" style={{ fontSize: "9px", letterSpacing: "0.3em" }}>{t("tagline")}</p>
      </motion.div>

      <AnimatePresence mode="wait">
        {appState === "select" && (
          <motion.div key="selection" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="w-full max-w-sm space-y-3">
            <button onClick={() => setAppState("carousel")} className="flex items-center gap-2 text-text-muted hover:text-text-primary text-sm mb-2 transition-colors">
              <ArrowLeft size={15} />{t("back")}
            </button>

            {portals.map((portal) => {
              const Icon = portal.icon;
              return (
                <button key={portal.id} onClick={() => selectPortal(portal.id)} className="w-full flex items-center gap-4 px-5 py-4 rounded-card transition-all duration-200 active:scale-[0.97]"
                  style={portal.gradient
                    ? { background: "#d4f56a", color: "var(--color-bg)" }
                    : { background: "var(--color-surface)", border: "1px solid rgba(255,255,255,0.07)", color: "var(--color-text)" }}>
                  <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: portal.gradient ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.05)" }}>
                    <Icon size={17} />
                  </div>
                  <div className="text-left">
                    <p className="font-syne font-semibold text-sm">{t(portal.labelKey)}</p>
                    {portal.subKey && (
                      <p className="text-xs mt-0.5" style={{ color: portal.gradient ? "rgba(7,11,20,0.65)" : "var(--color-muted)" }}>{t(portal.subKey)}</p>
                    )}
                  </div>
                  <ChevronRight size={16} className="ml-auto opacity-50" />
                </button>
              );
            })}

            <div className="hidden md:block pt-2 space-y-2">
              {secondaryLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <button key={link.labelKey} onClick={() => selectPortal(link.id)} className="w-full flex items-center gap-3 px-4 py-3 text-text-muted hover:text-text-primary transition-colors" style={{ borderRadius: "var(--radius-input)" }}>
                    <Icon size={13} />
                    <span className="font-syne font-medium" style={{ fontSize: "10px", letterSpacing: "0.16em", textTransform: "uppercase" }}>{t(link.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {appState === "login" && (
          <motion.div key="form-login" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="w-full max-w-sm">
            <button onClick={() => { resetForm(); setAppState("select"); }} className="flex items-center gap-2 text-text-muted hover:text-text-primary text-sm mb-6 transition-colors">
              <ArrowLeft size={15} />{t("back")}
            </button>

            <h2 className="font-syne font-bold text-text-primary mb-1" style={{ fontSize: "1.25rem", lineHeight: 1.2 }}>
              {selected === "patient" && t("portals.patient.label")}
              {selected === "doctor" && t("portals.doctor.label")}
              {selected === "admin" && t("portals.admin.label")}
            </h2>
            <p className="text-sm text-text-muted mb-7">{t("login.subtitle")}</p>

            <form onSubmit={handleLogin} className="space-y-3">
              <input type="email" placeholder={t("login.email_placeholder")} value={email} onChange={(e) => setEmail(e.target.value)} required className={inputCls} style={inputStyle} {...inputFocus} />
              <div className="relative">
                <input type={showPassword ? "text" : "password"} placeholder={t("login.password_placeholder")} value={password} onChange={(e) => setPassword(e.target.value)} required className={`${inputCls} pr-12`} style={inputStyle} {...inputFocus} />
                <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)} className={passwordToggleCls}>
                  {showPassword ? <EyeOff size={16} strokeWidth={1.9} /> : <Eye size={16} strokeWidth={1.9} />}
                </button>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => { setError(null); setSuccessMsg(null); setPassword(""); setAppState("forgot"); }}
                  className="text-xs text-text-muted hover:text-text-primary transition-colors"
                >
                  {t("login.forgot_password")}
                </button>
              </div>
              {error && <p className="text-xs font-medium" style={{ color: "var(--color-danger)" }}>{error}</p>}
              <button type="submit" disabled={loading} className="w-full text-app-bg font-syne font-semibold py-4 text-sm transition-all duration-200 active:scale-[0.97] disabled:opacity-50" style={{ background: "#d4f56a", borderRadius: "var(--radius-input)" }}>
                {loading ? t("login.submitting") : t("login.submit")}
              </button>
            </form>

            {(selected === "patient" || selected === "doctor") && (
              <p className="text-center text-xs text-text-muted mt-6">
                {t("login.no_account")}{" "}
                <button onClick={() => startSignup(selected === "doctor" ? "doctor" : "user")} className="font-medium transition-colors" style={{ color: "#d4f56a" }}>
                  {selected === "doctor" ? t("login.signup_doctor_link") : t("login.signup_link")}
                </button>
              </p>
            )}
          </motion.div>
        )}

        {appState === "forgot" && (
          <motion.div key="form-forgot" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="w-full max-w-sm">
            <button onClick={() => { setError(null); setSuccessMsg(null); setAppState("login"); }} className="flex items-center gap-2 text-text-muted hover:text-text-primary text-sm mb-6 transition-colors">
              <ArrowLeft size={15} />{t("back")}
            </button>

            <h2 className="font-syne font-bold text-text-primary mb-1" style={{ fontSize: "1.25rem", lineHeight: 1.2 }}>
              {t("forgot.title")}
            </h2>
            <p className="text-sm text-text-muted mb-7">{t("forgot.subtitle")}</p>

            {successMsg ? (
              <div className="px-5 py-5 text-sm text-center" style={{ background: "rgba(212,245,106,0.08)", border: "1px solid rgba(212,245,106,0.25)", borderRadius: "var(--radius-card)", color: "#d4f56a" }}>
                {successMsg}
                <button onClick={() => { resetForm(); setAppState("login"); }} className="block mx-auto mt-3 text-xs underline" style={{ color: "var(--color-muted)" }}>{t("forgot.back_to_login")}</button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-3">
                <input type="email" placeholder={t("login.email_placeholder")} value={email} onChange={(e) => setEmail(e.target.value)} required className={inputCls} style={inputStyle} {...inputFocus} />
                {error && <p className="text-xs font-medium" style={{ color: "var(--color-danger)" }}>{error}</p>}
                <button type="submit" disabled={loading} className="w-full text-app-bg font-syne font-semibold py-4 text-sm transition-all duration-200 active:scale-[0.97] disabled:opacity-50" style={{ background: "#d4f56a", borderRadius: "var(--radius-input)" }}>
                  {loading ? t("forgot.submitting") : t("forgot.submit")}
                </button>
              </form>
            )}
          </motion.div>
        )}

        {appState === "signup" && (
          <motion.div key="form-signup" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="w-full max-w-[520px]">
            <button onClick={() => { resetForm(); setAppState(isDoctorSignup ? "login" : "carousel"); }} className="flex items-center gap-2 text-text-muted hover:text-text-primary text-sm mb-6 transition-colors">
              <ArrowLeft size={15} />{t("back")}
            </button>

            <h2 className="font-syne font-bold text-text-primary mb-1" style={{ fontSize: "1.25rem", lineHeight: 1.2 }}>
              {signupTitle}
            </h2>
            <p className="text-sm text-text-muted mb-5">
              {signupSubtitle}
            </p>

            {!successMsg && (
              <div className="mb-5">
                <p className="mb-2 font-syne text-[10px] font-medium uppercase tracking-[0.16em] text-text-muted">
                  {t("signup.account_type_label")}
                </p>
                <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t("signup.account_type_label")}>
                  {signupOptions.map((option) => {
                    const active = signupKind === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          setSignupKind(option.id);
                          setSelected(option.id === "doctor" ? "doctor" : "patient");
                          setError(null);
                          setSuccessMsg(null);
                        }}
                        className="group relative overflow-hidden rounded-[var(--radius-card)] border text-left transition-all duration-200 active:scale-[0.98]"
                        style={{
                          borderColor: active ? "rgba(212,245,106,0.65)" : "rgba(255,255,255,0.08)",
                          background: active
                            ? "linear-gradient(145deg, rgba(212,245,106,0.16), rgba(212,245,106,0.045))"
                            : "rgba(255,255,255,0.025)",
                          boxShadow: active ? "0 0 0 1px rgba(212,245,106,0.16), 0 14px 32px rgba(212,245,106,0.08)" : "none",
                        }}
                      >
                        <div className="relative h-28 w-full overflow-hidden bg-black sm:h-32">
                          <Image
                            src={option.image}
                            alt=""
                            width={640}
                            height={640}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            priority={false}
                          />
                          <div
                            aria-hidden
                            className="absolute inset-0"
                            style={{
                              background:
                                "linear-gradient(to bottom, rgba(0,0,0,0.05), rgba(0,0,0,0.34) 65%, rgba(0,0,0,0.72))",
                            }}
                          />
                          <span
                            aria-hidden
                            className="absolute left-3 top-3 h-2.5 w-2.5 rounded-full"
                            style={{
                              background: active ? "#d4f56a" : "rgba(255,255,255,0.35)",
                              boxShadow: active ? "0 0 18px rgba(212,245,106,0.75)" : "none",
                            }}
                          />
                        </div>
                        <div className="p-4">
                          <div className="mb-1 flex items-center justify-between gap-3">
                            <p className="font-syne text-base font-semibold text-text-primary">
                              {t(option.labelKey)}
                            </p>
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                              style={{
                                color: active ? "#d4f56a" : "var(--color-muted)",
                                border: active ? "1px solid rgba(212,245,106,0.42)" : "1px solid rgba(255,255,255,0.1)",
                                background: active ? "rgba(212,245,106,0.08)" : "rgba(255,255,255,0.035)",
                              }}
                            >
                              {active ? t("signup.selected_badge") : t("signup.choose_badge")}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-text-muted">
                            {t(option.subKey)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {successMsg ? (
              <div className="border border-brand-primary/25 bg-brand-primary/[0.07] px-5 py-6 text-center" style={{ borderRadius: "var(--radius-card)" }} aria-live="polite">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-brand-primary/30 bg-brand-primary/10 text-brand-primary">
                  <MailCheck size={23} />
                </span>
                <p className="mt-4 font-syne text-base font-bold text-text-primary">
                  {t("signup.confirmation_title")}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">
                  {successMsg}
                </p>
                <div className="mt-4 flex items-center justify-center gap-2 text-xs font-medium text-brand-primary">
                  <LoaderCircle size={14} className="animate-spin" />
                  {t("signup.confirmation_waiting")}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-text-muted">
                  {t("signup.confirmation_automatic")}
                </p>
                {error && <p className="mt-3 text-xs font-medium text-red-400">{error}</p>}
                {resendSent && (
                  <p className="mt-3 text-xs font-medium text-brand-primary">
                    {t("signup.resend_success")}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void handleResendConfirmation()}
                  disabled={resendLoading}
                  className="mx-auto mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-[var(--radius-input)] border border-white/10 px-4 font-syne text-xs font-semibold text-text-primary transition-colors hover:bg-white/5 disabled:opacity-50"
                >
                  <RefreshCw size={14} className={resendLoading ? "animate-spin" : ""} />
                  {resendLoading ? t("signup.resending") : t("signup.resend")}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="space-y-3">
                  <p className="font-syne text-[10px] font-medium uppercase tracking-[0.16em] text-text-muted">
                    {t("signup.oauth_label")}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {oauthOptions.map(({ provider, labelKey, ariaKey, Icon }) => (
                      <button
                        key={provider}
                        type="button"
                        aria-label={t(ariaKey)}
                        onClick={() => void handleOAuthSignup(provider)}
                        disabled={loading}
                        className="flex h-11 items-center justify-center gap-2 rounded-[var(--radius-input)] border px-3 text-xs font-syne font-semibold text-text-primary transition-all duration-200 hover:bg-white/5 active:scale-[0.97] disabled:opacity-50"
                        style={{ borderColor: "rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.025)" }}
                      >
                        <Icon />
                        <span className="truncate">{t(labelKey)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="h-px flex-1 bg-white/10" />
                  <span className="font-syne text-[10px] font-medium uppercase tracking-[0.16em] text-text-muted">
                    {t("signup.oauth_divider")}
                  </span>
                  <span className="h-px flex-1 bg-white/10" />
                </div>

                <input type="text" placeholder={t("signup.name_placeholder")} value={name} onChange={(e) => setName(e.target.value)} required className={inputCls} style={inputStyle} {...inputFocus} />

                {!isDoctorSignup && (
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder={t("signup.cpf_placeholder")}
                    value={cpf}
                    onChange={(e) => setCpf(maskCpf(e.target.value))}
                    required
                    maxLength={14}
                    className={inputCls}
                    style={inputStyle}
                    {...inputFocus}
                  />
                )}

                {isDoctorSignup && (
                  <>
                    <input type="tel" placeholder={t("signup.phone_placeholder")} value={phone} onChange={(e) => setPhone(e.target.value)} required className={inputCls} style={inputStyle} {...inputFocus} />
                    <div>
                      <p className="text-text-muted font-syne font-medium mb-2" style={{ fontSize: "10px", letterSpacing: "0.16em", textTransform: "uppercase" }}>{t("signup.specialty_label")}</p>
                      <div className="flex flex-wrap gap-2">
                        {SPECIALTIES.map((s) => {
                          const active = specialty === s.value;
                          return (
                            <button key={s.value} type="button" onClick={() => setSpecialty(s.value)} className="px-3.5 py-2 text-xs font-medium transition-all duration-200 active:scale-[0.96]"
                              style={{ borderRadius: "999px", background: active ? "#d4f56a" : "var(--color-surface)", border: active ? "1px solid transparent" : "1px solid rgba(255,255,255,0.08)", color: active ? "var(--color-bg)" : "var(--color-muted)" }}>
                              {t(`signup.specialties.${s.value}`)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <input type="text" placeholder={t("signup.registration_placeholder_optional", { label: regLabel })} value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} className={inputCls} style={inputStyle} {...inputFocus} />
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

                <input type="email" placeholder={t("login.email_placeholder")} value={email} onChange={(e) => setEmail(e.target.value)} required className={inputCls} style={inputStyle} {...inputFocus} />

                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder={t("signup.password_placeholder")}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={PASSWORD_MIN_LENGTH}
                    autoComplete="new-password"
                    aria-describedby="signup-password-strength"
                    className={`${inputCls} pr-12`}
                    style={inputStyle}
                    {...inputFocus}
                  />
                  <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)} className={passwordToggleCls}>
                    {showPassword ? <EyeOff size={16} strokeWidth={1.9} /> : <Eye size={16} strokeWidth={1.9} />}
                  </button>
                </div>
                <PasswordStrengthMeter
                  id="signup-password-strength"
                  password={password}
                  confirmPassword={confirmPassword}
                  copy={passwordStrengthCopy}
                />
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder={t("signup.confirm_password_placeholder")}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={PASSWORD_MIN_LENGTH}
                    autoComplete="new-password"
                    className={`${inputCls} pr-12`}
                    style={inputStyle}
                    {...inputFocus}
                  />
                  <button type="button" aria-label={showConfirmPassword ? "Hide password" : "Show password"} onClick={() => setShowConfirmPassword(!showConfirmPassword)} className={passwordToggleCls}>
                    {showConfirmPassword ? <EyeOff size={16} strokeWidth={1.9} /> : <Eye size={16} strokeWidth={1.9} />}
                  </button>
                </div>

                {error && <p className="text-xs font-medium" style={{ color: "var(--color-danger)" }}>{error}</p>}

                <button type="submit" disabled={loading} className="w-full text-app-bg font-syne font-semibold py-4 text-sm transition-all duration-200 active:scale-[0.97] disabled:opacity-50" style={{ background: "#d4f56a", borderRadius: "var(--radius-input)" }}>
                  {loading ? t("signup.submitting") : signupSubmit}
                </button>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true" className="shrink-0">
      <path d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.79 2.71v2.26h2.9c1.7-1.56 2.69-3.87 2.69-6.61z" fill="#4285F4" />
      <path d="M9 18c2.43 0 4.47-.81 5.96-2.18l-2.9-2.26c-.8.54-1.83.86-3.06.86a5.36 5.36 0 0 1-5.04-3.71H.95v2.33A8.99 8.99 0 0 0 9 18z" fill="#34A853" />
      <path d="M3.96 10.71A5.39 5.39 0 0 1 3.68 9c0-.59.1-1.16.28-1.71V4.96H.95A8.99 8.99 0 0 0 0 9c0 1.45.35 2.83.95 4.04l3.01-2.33z" fill="#FBBC05" />
      <path d="M9 3.58c1.32 0 2.51.45 3.45 1.34l2.58-2.58A8.99 8.99 0 0 0 9 0 8.99 8.99 0 0 0 .95 4.96l3.01 2.33A5.36 5.36 0 0 1 9 3.58z" fill="#EA4335" />
    </svg>
  );
}

function LinkedInMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <rect width="24" height="24" rx="4" fill="#0A66C2" />
      <path d="M7.15 9.48H4.7v7.84h2.45V9.48ZM5.92 8.41a1.42 1.42 0 1 0 0-2.83 1.42 1.42 0 0 0 0 2.83Zm11.4 5.1c0-2.42-1.29-3.55-3.01-3.55a2.6 2.6 0 0 0-2.35 1.3h-.04V9.48H9.57v7.84h2.45v-3.88c0-1.02.2-2.01 1.46-2.01 1.24 0 1.26 1.16 1.26 2.08v3.81h2.58v-3.81Z" fill="#fff" />
    </svg>
  );
}

function FacebookMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <rect width="24" height="24" rx="12" fill="#1877F2" />
      <path d="M15.12 8.1H13.5c-.51 0-.68.25-.68.84v1.16h2.24l-.3 2.2h-1.94V18h-2.3v-5.7h-1.9v-2.2h1.9V8.76c0-1.9 1.16-2.96 2.84-2.96.8 0 1.49.06 1.76.09V8.1Z" fill="#fff" />
    </svg>
  );
}
