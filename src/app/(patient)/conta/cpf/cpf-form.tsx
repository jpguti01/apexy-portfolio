"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { maskCpf, unmaskCpf, isValidCpf } from "@/lib/cpf";

export function CpfForm() {
  const router = useRouter();
  const params = useSearchParams();
  const returnTo = params.get("returnTo") ?? "/hoje";

  const [cpf, setCpf] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isValidCpf(cpf)) {
      setError("CPF inválido. Verifique os dígitos.");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/patient/perfil/cpf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cpf: unmaskCpf(cpf) }),
    });
    setLoading(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError((json as { error?: string }).error ?? "Falha ao salvar");
      return;
    }
    router.push(returnTo);
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block text-sm text-text-muted" htmlFor="cpf">CPF</label>
      <input
        id="cpf"
        inputMode="numeric"
        value={cpf}
        onChange={(e) => setCpf(maskCpf(e.target.value))}
        placeholder="000.000.000-00"
        required
        maxLength={14}
        className="w-full rounded-lg bg-app-bg2 border border-[var(--color-border)] px-3 py-2 text-sm text-text-primary"
      />
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-gradient-primary px-4 py-3 text-sm font-medium text-on-primary disabled:opacity-50"
      >
        {loading ? "Salvando..." : "Salvar e continuar"}
      </button>
    </form>
  );
}
