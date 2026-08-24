"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PasswordStrengthMeter } from "@/components/auth/password-strength-meter";
import { maskCpf, unmaskCpf, isValidCpf } from "@/lib/cpf";
import { PASSWORD_MIN_LENGTH } from "@/lib/security/password-strength";

export function BookingForm({ slotId, isAuthed }: { slotId: string; isAuthed: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [cpf, setCpf] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isAuthed && !isValidCpf(cpf)) {
      setError("CPF inválido. Verifique os dígitos.");
      return;
    }

    setLoading(true);
    const body: Record<string, unknown> = { slot_id: slotId };
    if (!isAuthed) {
      body.signup = {
        name,
        email,
        phone,
        cpf: unmaskCpf(cpf),
        password,
      };
    }
    const res = await fetch("/api/public/agendar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setLoading(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      const errCode = (json as { error?: string }).error;
      if (errCode === "CPF_REQUIRED") {
        const next = encodeURIComponent(window.location.pathname);
        router.push(`/conta/cpf?returnTo=${next}`);
        return;
      }
      const passwordErrors: Record<string, string> = {
        password_too_short: "A senha precisa ter pelo menos 12 caracteres.",
        password_too_simple: "Use maiuscula, minuscula, numero, simbolo e evite sequencias obvias.",
        password_compromised: "Essa senha apareceu em vazamentos conhecidos. Escolha uma senha exclusiva.",
      };
      if (errCode && passwordErrors[errCode]) {
        setError(passwordErrors[errCode]);
        return;
      }
      setError(errCode ?? "Falha ao agendar");
      return;
    }
    const json = (await res.json()) as { payment_link: string };
    window.location.href = json.payment_link;
  }

  const inputCls =
    "w-full rounded-lg bg-[var(--material-control)] border border-[var(--color-border)] px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-brand-primary-soft-50";
  return (
    <form onSubmit={submit} className="space-y-3">
      {!isAuthed && (
        <>
          <label className="sr-only" htmlFor="bf-name">Nome completo</label>
          <input id="bf-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome completo" required minLength={2} className={inputCls} />
          <label className="sr-only" htmlFor="bf-email">Email</label>
          <input id="bf-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" required className={inputCls} />
          <label className="sr-only" htmlFor="bf-phone">WhatsApp</label>
          <input id="bf-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp com DDD" required minLength={8} className={inputCls} />
          <label className="sr-only" htmlFor="bf-cpf">CPF</label>
          <input
            id="bf-cpf"
            inputMode="numeric"
            value={cpf}
            onChange={(e) => setCpf(maskCpf(e.target.value))}
            placeholder="CPF (000.000.000-00)"
            required
            maxLength={14}
            className={inputCls}
          />
          <label className="sr-only" htmlFor="bf-password">Senha</label>
          <input
            id="bf-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Crie uma senha forte"
            required
            minLength={PASSWORD_MIN_LENGTH}
            autoComplete="new-password"
            aria-describedby="booking-password-strength"
            className={inputCls}
          />
          <PasswordStrengthMeter id="booking-password-strength" password={password} />
        </>
      )}
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-card bg-brand-primary px-4 py-3 text-sm font-semibold font-syne text-on-primary hover:opacity-90 disabled:opacity-50 transition-opacity"
      >
        {loading ? "Reservando..." : "Continuar para pagamento"}
      </button>
      <p className="text-xs text-text-muted text-center">Pagamento via PIX. O horário fica reservado por 3 dias.</p>
    </form>
  );
}
