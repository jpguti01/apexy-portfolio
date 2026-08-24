"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, FileUp, Loader2, Upload, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface Props {
  open: boolean;
  onClose: () => void;
  doctorId: string | null;
  onImported: (count: number) => void;
}

const TEMPLATE = `name,brand,category,unit,ref_qty,ref_weight_g,protein_g,fat_g,carbs_g,fiber_g,sodium_mg,calories
Arroz integral cozido,,Carboidratos,g,100,100,2.6,1.0,25.0,2.7,1,124
Pão integral 12 grãos,Wickbold,Carboidratos,fatia,2,50,5.0,2.5,22.0,3.5,210,135
Whey Protein concentrado,Growth,Suplementos,g,30,30,22.5,1.5,2.5,0.5,60,120`;

type ParsedRow = {
  name: string; brand: string | null; category: string | null; unit: string;
  ref_qty: number; ref_weight_g: number;
  protein_g: number; fat_g: number; carbs_g: number;
  fiber_g: number; sodium_mg: number; calories: number;
};

const MAX_ROWS = 500;

/**
 * Detecta separador da primeira linha. Excel BR exporta com `;` (pq vírgula é decimal);
 * Excel US/Mac exporta com `,`. Detecção: se header tem mais `;` que `,`, usa `;`.
 */
function detectSeparator(headerLine: string): "," | ";" {
  const semis = (headerLine.match(/;/g) ?? []).length;
  const commas = (headerLine.match(/,/g) ?? []).length;
  return semis > commas ? ";" : ",";
}

function parseCsv(text: string): { rows: ParsedRow[]; errors: string[]; separator: "," | ";" } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { rows: [], errors: ["Arquivo vazio."], separator: "," };

  const separator = detectSeparator(lines[0]);
  const header = lines[0].split(separator).map((h) => h.trim().toLowerCase());
  const required = ["name","category","unit","ref_qty","ref_weight_g","protein_g","fat_g","carbs_g","fiber_g","sodium_mg","calories"];
  const missing = required.filter((e) => !header.includes(e));
  if (missing.length > 0) return { rows: [], errors: [`Colunas faltando: ${missing.join(", ")}`], separator };

  const indexOf = (col: string) => header.indexOf(col);
  const brandIdx = indexOf("brand"); // -1 se ausente: brand é opcional
  const rows: ParsedRow[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(separator).map((c) => c.trim());
    const name = cells[indexOf("name")];
    if (!name) { errors.push(`Linha ${i + 1}: nome vazio, ignorada.`); continue; }
    const num = (col: string): number => {
      const raw = cells[indexOf(col)] ?? "";
      // replace(",", ".") cobre decimal BR quando separador é `;`. Quando separator
      // é `,`, split já consumiu vírgulas — replace fica no-op. Funciona pra ambos.
      const parsed = parseFloat(raw.replace(",", "."));
      return isNaN(parsed) ? 0 : parsed;
    };
    const brandCell = brandIdx >= 0 ? (cells[brandIdx] ?? "").trim() : "";
    rows.push({
      name,
      brand: brandCell.length > 0 ? brandCell : null,
      category: cells[indexOf("category")] || null,
      unit: cells[indexOf("unit")] || "g",
      ref_qty: num("ref_qty") || 100, ref_weight_g: num("ref_weight_g") || 100,
      protein_g: num("protein_g"), fat_g: num("fat_g"), carbs_g: num("carbs_g"),
      fiber_g: num("fiber_g"), sodium_mg: num("sodium_mg"), calories: num("calories"),
    });
  }

  if (rows.length > MAX_ROWS) {
    return {
      rows: [],
      errors: [`Limite de ${MAX_ROWS} alimentos por importação (encontradas ${rows.length}). Divida em lotes menores.`],
      separator,
    };
  }

  return { rows, errors, separator };
}

function downloadTemplate() {
  const blob = new Blob([TEMPLATE], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "template-alimentos.csv"; a.click();
  URL.revokeObjectURL(url);
}

export function FoodCsvImportModal({ open, onClose, doctorId, onImported }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParsedRow[] | null>(null);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [separator, setSeparator] = useState<"," | ";">(",");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(f: File) {
    setFile(f); setError(null); setParsed(null); setParseErrors([]);
    const text = await f.text();
    const result = parseCsv(text);
    setParsed(result.rows); setParseErrors(result.errors); setSeparator(result.separator);
  }

  async function submit() {
    if (!parsed || parsed.length === 0 || !doctorId) return;
    setLoading(true); setError(null);
    const supabase = createClient();
    const payload = parsed.map((p) => ({ ...p, doctor_id: doctorId, is_public: false }));
    const { error: insertError, count } = await supabase.from("food_library").insert(payload, { count: "exact" });
    setLoading(false);
    if (insertError) { setError(`Erro: ${insertError.message}`); return; }
    onImported(count ?? payload.length);
    reset();
    onClose();
  }

  function reset() { setFile(null); setParsed(null); setParseErrors([]); setError(null); }

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <motion.div
            initial={{ y: 8, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg bg-surface border border-[var(--color-border)] rounded-card shadow-2xl overflow-hidden"
          >
            <header className="flex items-start justify-between px-5 py-4 border-b border-[var(--color-border)]">
              <div>
                <h2 className="text-sm font-semibold text-text-primary">Importar alimentos via CSV</h2>
                <p className="text-[11px] text-text-muted mt-0.5">Envie um CSV com nome, categoria, macros e calorias.</p>
              </div>
              <button onClick={() => { reset(); onClose(); }} className="w-7 h-7 flex items-center justify-center text-text-muted hover:text-text-primary" aria-label="Fechar">
                <X size={15} />
              </button>
            </header>

            <div className="p-5 space-y-4">
              <button onClick={downloadTemplate} className="inline-flex items-center gap-2 text-xs text-brand-primary hover:underline">
                <Download size={12} />Baixar template de exemplo
              </button>

              {!file && (
                <label className="block border-2 border-dashed border-[var(--color-border)] hover:border-brand-primary-soft-40 rounded-card p-8 text-center cursor-pointer transition-colors">
                  <Upload size={20} className="mx-auto mb-2 text-text-muted" />
                  <p className="text-sm text-text-primary">Clique para selecionar um arquivo CSV</p>
                  <p className="text-[11px] text-text-muted mt-1">UTF-8 · separador `,` ou `;` (auto-detect)</p>
                  <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
                </label>
              )}

              {file && parsed && (
                <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-input p-3">
                  <div className="flex items-center gap-2 text-xs">
                    <FileUp size={12} className="text-brand-primary" />
                    <span className="text-text-primary font-medium">{file.name}</span>
                    <span className="text-text-muted">· {parsed.length} alimento{parsed.length === 1 ? "" : "s"}</span>
                    <span className="text-text-muted/60">· sep `{separator}`</span>
                    <button onClick={reset} className="ml-auto text-[11px] text-text-muted hover:text-danger">Trocar</button>
                  </div>
                  {parsed.length > 0 && (
                    <ul className="mt-2 max-h-32 overflow-y-auto text-[11px] text-text-muted space-y-0.5">
                      {parsed.slice(0, 10).map((r, i) => (
                        <li key={i}>
                          • {r.name}{r.brand ? <span className="text-[#9cc84a]"> · {r.brand}</span> : null} <span className="text-text-muted/60">({Math.round(r.calories)} kcal · P {r.protein_g} L {r.fat_g} C {r.carbs_g})</span>
                        </li>
                      ))}
                      {parsed.length > 10 && <li className="text-text-muted/60">+ {parsed.length - 10} outros</li>}
                    </ul>
                  )}
                </div>
              )}

              {parseErrors.length > 0 && (
                <div className="bg-[#F59E0B]/10 border border-[#F59E0B]/30 rounded-input px-3 py-2 text-xs text-[#F59E0B] space-y-1">
                  {parseErrors.slice(0, 5).map((e, i) => <p key={i}>{e}</p>)}
                  {parseErrors.length > 5 && <p>+ {parseErrors.length - 5} avisos</p>}
                </div>
              )}

              {error && <p className="text-xs text-danger bg-danger/10 border border-danger/30 rounded-input px-3 py-2">{error}</p>}
            </div>

            <footer className="px-5 py-3 border-t border-[var(--color-border)] flex gap-2">
              <button onClick={() => { reset(); onClose(); }} disabled={loading} className="flex-1 text-xs text-text-muted border border-[var(--color-border)] rounded-input py-2.5 hover:bg-[var(--material-card)] transition-colors disabled:opacity-50">Cancelar</button>
              <button onClick={submit} disabled={loading || !parsed || parsed.length === 0} className="flex-1 text-xs font-medium bg-brand-primary text-on-primary rounded-input py-2.5 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2">
                {loading ? <><Loader2 size={12} className="animate-spin" />Importando…</> : `Importar ${parsed?.length ?? 0} alimento${(parsed?.length ?? 0) === 1 ? "" : "s"}`}
              </button>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
