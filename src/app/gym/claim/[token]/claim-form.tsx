"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { User, Phone, Lock, Eye, EyeOff } from "lucide-react";
import { PasswordStrengthMeter } from "@/components/auth/password-strength-meter";
import { PASSWORD_MIN_LENGTH } from "@/lib/security/password-strength";
import { claimGymOwnerInvite } from "./actions";

function formatPhoneBR(phone: string): string {
  // 5511998765432 → +55 11 99876-5432
  const digits = phone.replace(/\D+/g, "");
  if (digits.length === 13 && digits.startsWith("55")) {
    return `+${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 9)}-${digits.slice(9)}`;
  }
  if (digits.length === 12 && digits.startsWith("55")) {
    return `+${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 8)}-${digits.slice(8)}`;
  }
  return phone;
}

export function ClaimForm({
  token,
  ownerName,
  ownerPhone,
}: {
  token: string;
  ownerName: string;
  ownerPhone: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  return (
    <form
      action={(formData) => {
        const pw1 = String(formData.get("password") ?? "");
        const pw2 = String(formData.get("password2") ?? "");
        if (pw1.length < PASSWORD_MIN_LENGTH) {
          setError("Senha precisa ter pelo menos 12 caracteres");
          return;
        }
        if (pw1 !== pw2) {
          setError("Senhas não batem");
          return;
        }
        setError(null);
        startTransition(async () => {
          const result = await claimGymOwnerInvite(token, pw1);
          if (result.error) {
            const policyErrors: Record<string, string> = {
              password_too_short: "Senha precisa ter pelo menos 12 caracteres",
              password_too_simple: "Use maiuscula, minuscula, numero, simbolo e evite sequencias obvias",
              password_compromised: "Essa senha apareceu em vazamentos conhecidos. Use uma senha exclusiva",
            };
            setError(policyErrors[result.error] ?? result.error);
          } else {
            router.push("/gym/membros");
          }
        });
      }}
      className="space-y-5"
    >
      {/* Dados confirmados (read-only) */}
      <div className="space-y-3 p-4 rounded-xl bg-[var(--color-bg2)]/50 border border-[var(--color-border)]/60">
        <div className="text-[10px] uppercase tracking-[0.16em] font-semibold text-[var(--color-muted)]">
          Confirma seus dados
        </div>

        <div className="flex items-center gap-3">
          <User size={15} className="text-[var(--color-muted)] shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] text-[var(--color-muted)]">Seu nome</div>
            <div className="text-sm font-medium truncate">{ownerName}</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Phone size={15} className="text-[var(--color-muted)] shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] text-[var(--color-muted)]">Seu WhatsApp (será seu login)</div>
            <div className="text-sm font-medium truncate">{formatPhoneBR(ownerPhone)}</div>
          </div>
        </div>
      </div>

      {/* Senha + confirmar */}
      <div className="space-y-3">
        <PasswordField
          name="password"
          label="Crie uma senha"
          hint="Minimo 12 caracteres, com maiuscula, minuscula, numero e simbolo."
          show={showPw}
          onToggle={() => setShowPw((p) => !p)}
          value={password}
          onChange={setPassword}
        />

        <PasswordField
          name="password2"
          label="Confirma a senha"
          show={showPw}
          onToggle={() => setShowPw((p) => !p)}
          value={confirmPassword}
          onChange={setConfirmPassword}
        />
        <PasswordStrengthMeter password={password} confirmPassword={confirmPassword} />
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full px-6 py-3 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] font-semibold disabled:opacity-50 hover:opacity-90 transition-opacity"
      >
        {pending ? "Criando sua conta..." : "Entrar no Apex"}
      </button>

      <p className="text-center text-xs text-[var(--color-muted)]">
        Ao continuar, você aceita ser o admin da sua academia no Apex.
      </p>
    </form>
  );
}

function PasswordField({
  name,
  label,
  hint,
  show,
  onToggle,
  value,
  onChange,
}: {
  name: string;
  label: string;
  hint?: string;
  show: boolean;
  onToggle: () => void;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <div className="text-sm font-medium text-[var(--color-text)] mb-1.5">{label}</div>
      <div className="relative">
        <Lock
          size={15}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)] pointer-events-none"
        />
        <input
          name={name}
          type={show ? "text" : "password"}
          required
          minLength={PASSWORD_MIN_LENGTH}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete="new-password"
          className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-[var(--color-bg2)] border border-[var(--color-border)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors"
          tabIndex={-1}
          aria-label={show ? "Esconder senha" : "Mostrar senha"}
        >
          {show ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
      {hint && <div className="text-xs text-[var(--color-muted)] mt-1.5">{hint}</div>}
    </label>
  );
}
