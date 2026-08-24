"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { parseGymMembersCsv, type ParsedMemberRow, type CsvParseError } from "@/lib/gym/csv-parser";

export function CsvUploadForm() {
  const router = useRouter();
  const [rows, setRows] = useState<ParsedMemberRow[]>([]);
  const [errors, setErrors] = useState<CsvParseError[]>([]);
  const [duplicates, setDuplicates] = useState<ParsedMemberRow[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleFile(file: File) {
    const content = await file.text();
    const result = parseGymMembersCsv(content);
    setRows(result.rows);
    setErrors(result.errors);
    setDuplicates(result.duplicates);
    setErrorMessage(null);
  }

  async function handleConfirm() {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/gym/members/csv-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      router.push("/gym/membros");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-8">
      <h1 className="text-2xl font-semibold mb-2">Importar membros</h1>
      <p className="text-[var(--color-muted)] text-sm mb-6">
        CSV com colunas: <code>nome, telefone, email, data_nascimento, status_academia, data_entrada</code>
      </p>

      <input
        type="file"
        accept=".csv,text/csv"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
        }}
        className="block mb-6"
      />

      {(rows.length > 0 || errors.length > 0 || duplicates.length > 0) && (
        <div className="mb-6 grid grid-cols-3 gap-4">
          <div className="rounded-lg border border-[var(--color-border)] p-4">
            <div className="text-2xl font-semibold">{rows.length}</div>
            <div className="text-sm text-[var(--color-muted)]">Válidos pra importar</div>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-4">
            <div className="text-2xl font-semibold">{duplicates.length}</div>
            <div className="text-sm text-[var(--color-muted)]">Duplicados (ignorados)</div>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-4">
            <div className="text-2xl font-semibold">{errors.length}</div>
            <div className="text-sm text-[var(--color-muted)]">Com erro (ignorados)</div>
          </div>
        </div>
      )}

      {rows.length > 0 && (
        <div className="border border-[var(--color-border)] rounded-lg overflow-hidden mb-6">
          <table className="w-full text-sm">
            <thead className="bg-[var(--color-bg2)]">
              <tr>
                <th className="text-left p-3">Nome</th>
                <th className="text-left p-3">Telefone</th>
                <th className="text-left p-3">Email</th>
                <th className="text-left p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 20).map((r, i) => (
                <tr key={i} className="border-t border-[var(--color-border)]">
                  <td className="p-3">{r.name}</td>
                  <td className="p-3">{r.phone ?? "—"}</td>
                  <td className="p-3">{r.email ?? "—"}</td>
                  <td className="p-3">{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > 20 && (
            <div className="p-3 text-sm text-[var(--color-muted)] bg-[var(--color-bg2)]">
              + {rows.length - 20} linhas adicionais
            </div>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="mb-4 p-4 rounded-lg bg-red-500/10 text-red-300 text-sm">{errorMessage}</div>
      )}

      <button
        type="button"
        onClick={handleConfirm}
        disabled={rows.length === 0 || submitting}
        className="px-6 py-3 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] font-medium disabled:opacity-50"
      >
        {submitting ? "Importando..." : `Importar ${rows.length} membros`}
      </button>
    </div>
  );
}
