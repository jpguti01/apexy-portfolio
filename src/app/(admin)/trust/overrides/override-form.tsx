"use client";

import { useState } from "react";

type TierValue = "unranked" | "bronze" | "silver" | "gold";
type Status = "idle" | "loading" | "success" | "error";

export function OverrideForm() {
  const [doctorId, setDoctorId] = useState("");
  const [tier, setTier] = useState<TierValue>("bronze");
  const [reason, setReason] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/admin/trust/override", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doctorId, tier, reason }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "erro");
      setStatus("success");
      setMessage(
        json.changed
          ? `OK — ${json.fromTier} → ${json.toTier}`
          : json.message ?? "sem mudança"
      );
    } catch (err: unknown) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "erro desconhecido");
    }
  }

  return (
    <form onSubmit={submit} className="apex-card space-y-3 p-6">
      <label className="block text-sm">
        Doctor ID (UUID)
        <input
          className="inp mt-1 w-full"
          value={doctorId}
          onChange={(e) => setDoctorId(e.target.value)}
          required
        />
      </label>
      <label className="block text-sm">
        Tier alvo
        <select
          className="inp mt-1 w-full"
          value={tier}
          onChange={(e) => setTier(e.target.value as TierValue)}
        >
          <option value="unranked">Sem nível</option>
          <option value="bronze">Bronze</option>
          <option value="silver">Prata</option>
          <option value="gold">Ouro</option>
        </select>
      </label>
      <label className="block text-sm">
        Motivo (registrado em history)
        <textarea
          className="inp mt-1 w-full"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          required
          minLength={5}
        />
      </label>
      <button
        type="submit"
        disabled={status === "loading"}
        className="rounded-full bg-brand-primary px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
      >
        {status === "loading" ? "Aplicando..." : "Aplicar override"}
      </button>
      {message && (
        <p className={status === "error" ? "text-sm text-red-400" : "text-sm text-green-400"}>
          {message}
        </p>
      )}
    </form>
  );
}
