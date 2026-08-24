"use client";

import { useEffect, useState } from "react";

interface PricingRule {
  min_price_cents: number;
  max_price_cents: number;
  platform_fee_pct: number;
  display_name: string;
}

function brl(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
}

export default function PrecoPage() {
  const [rule, setRule] = useState<PricingRule | null>(null);
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);
  const [priceInput, setPriceInput] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/doctors/me/pricing-context")
      .then((r) => {
        if (!r.ok) throw new Error("load_failed");
        return r.json();
      })
      .then((d) => {
        setRule(d.rule);
        setCurrentPrice(d.current_price_cents);
        if (d.current_price_cents) {
          setPriceInput((d.current_price_cents / 100).toFixed(2).replace(".", ","));
        }
      })
      .catch(() => setLoadError("Não conseguimos carregar suas informações de preço. Tente recarregar a página."));
  }, []);

  const cents = (() => {
    const n = parseFloat(priceInput.replace(",", "."));
    return Number.isFinite(n) ? Math.round(n * 100) : 0;
  })();

  const liquido = rule ? cents : 0;
  const apexFee = rule ? Math.round(cents * (rule.platform_fee_pct / 100)) : 0;
  const totalPaciente = cents + apexFee;

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch("/api/doctors/me/pricing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ monthly_price_cents: cents }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.reason ?? json.error ?? "Erro ao salvar");
      } else {
        setSuccess(true);
        setCurrentPrice(cents);
      }
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  if (loadError) return <div className="p-6 text-sm text-red-500">{loadError}</div>;
  if (!rule) return <div className="p-6">Carregando…</div>;

  return (
    <div data-design="2.0" className="mx-auto max-w-2xl p-6 space-y-6">
      <h1 className="text-2xl font-syne">Defina seu preço mensal</h1>

      {!currentPrice && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          Você ainda não publicou seu preço — sem isso você não aparece no marketplace.
        </div>
      )}

      <div className="rounded-2xl bg-[var(--color-bg2)] p-5 space-y-4">
        <div className="text-sm text-[var(--color-muted)]">
          Faixa permitida para <strong>{rule.display_name}</strong>: {brl(rule.min_price_cents)} – {brl(rule.max_price_cents)}
        </div>

        <label className="block">
          <span className="text-sm">Preço mensal (R$)</span>
          <input
            className="inp mt-1 w-full"
            inputMode="decimal"
            value={priceInput}
            onChange={(e) => setPriceInput(e.target.value)}
            placeholder="150,00"
          />
        </label>

        <div className="rounded-xl bg-[var(--color-bg)] p-3 text-sm space-y-1">
          <div className="flex justify-between"><span>Você recebe (líquido)</span><span>{brl(liquido)}</span></div>
          <div className="flex justify-between text-[var(--color-muted)]"><span>Taxa Apex ({rule.platform_fee_pct}%)</span><span>{brl(apexFee)}</span></div>
          <div className="flex justify-between font-medium pt-1 border-t border-[var(--color-border)]"><span>Paciente paga</span><span>{brl(totalPaciente)}</span></div>
        </div>

        {error && <div className="text-sm text-red-500">{error}</div>}
        {success && <div className="text-sm text-brand-primary">Preço publicado!</div>}

        <button
          onClick={handleSave}
          disabled={saving || cents === 0}
          className="w-full rounded-full bg-brand-primary px-4 py-2 text-black font-medium disabled:opacity-50"
        >
          {saving ? "Salvando…" : "Publicar preço"}
        </button>
      </div>
    </div>
  );
}
