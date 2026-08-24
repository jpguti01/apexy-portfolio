"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface Props {
  open: boolean;
  onClose: () => void;
  doctorId: string | null;
  onCreated: (count: number) => void;
}

const WEEKDAYS = [
  { value: 1, short: "S", label: "Seg" },
  { value: 2, short: "T", label: "Ter" },
  { value: 3, short: "Q", label: "Qua" },
  { value: 4, short: "Q", label: "Qui" },
  { value: 5, short: "S", label: "Sex" },
  { value: 6, short: "S", label: "Sáb" },
  { value: 0, short: "D", label: "Dom" },
];

function toIsoDate(d: Date): string { return d.toISOString().split("T")[0]; }

export function RecurrenceModal({ open, onClose, doctorId, onCreated }: Props) {
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 3, 5]);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("12:00");
  const [durationMin, setDurationMin] = useState("50");
  const [weeks, setWeeks] = useState("4");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preview = (() => {
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    const dur = parseInt(durationMin, 10);
    if (!dur || endMin <= startMin) return 0;
    const slotsPerDay = Math.floor((endMin - startMin) / dur);
    const totalDays = selectedDays.length * parseInt(weeks || "0", 10);
    return slotsPerDay * totalDays;
  })();

  function toggleDay(d: number) {
    setSelectedDays((prev) => prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort());
  }

  async function generate() {
    if (!doctorId) { setError("Especialista não identificado."); return; }
    if (selectedDays.length === 0) { setError("Escolha pelo menos um dia."); return; }

    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    const dur = parseInt(durationMin, 10);
    const numWeeks = parseInt(weeks, 10);

    if (!dur || dur < 10) { setError("Duração inválida."); return; }
    if (endMin <= startMin) { setError("Hora final deve ser maior que a inicial."); return; }
    if (!numWeeks || numWeeks < 1) { setError("Semanas inválidas."); return; }

    setLoading(true); setError(null);

    try {
      const supabase = createClient();
      const rows: { doctor_id: string; date: string; time: string; duration_min: number; is_available: boolean }[] = [];
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      for (let w = 0; w < numWeeks; w++) {
        for (const dow of selectedDays) {
          const base = new Date(today);
          const todayDow = base.getDay();
          const offset = (dow - todayDow + 7) % 7;
          base.setDate(base.getDate() + offset + w * 7);
          for (let m = startMin; m + dur <= endMin; m += dur) {
            const hh = Math.floor(m / 60).toString().padStart(2, "0");
            const mm = (m % 60).toString().padStart(2, "0");
            rows.push({ doctor_id: doctorId, date: toIsoDate(base), time: `${hh}:${mm}:00`, duration_min: dur, is_available: true });
          }
        }
      }

      if (rows.length === 0) { setError("Nenhum slot gerado."); setLoading(false); return; }

      const { error: insertError, count } = await supabase
        .from("available_slots")
        .upsert(rows, { onConflict: "doctor_id,date,time", ignoreDuplicates: true, count: "exact" });

      if (insertError) { setError(`Erro ao salvar: ${insertError.message}`); setLoading(false); return; }

      onCreated(count ?? rows.length);
      onClose();
    } catch (err) {
      setError(`Erro inesperado: ${String(err)}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <motion.div
            initial={{ y: 8, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-surface border border-[var(--color-border)] rounded-card shadow-2xl overflow-hidden"
          >
            <header className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
              <div>
                <h2 className="text-sm font-semibold text-text-primary">Criar horários em série</h2>
                <p className="text-[11px] text-text-muted mt-0.5">Define dias, intervalo e duração — geramos todos os slots.</p>
              </div>
              <button onClick={onClose} className="w-7 h-7 flex items-center justify-center text-text-muted hover:text-text-primary transition-colors" aria-label="Fechar">
                <X size={15} />
              </button>
            </header>

            <div className="p-5 space-y-5">
              <div>
                <p className="text-[10px] font-semibold text-text-muted uppercase tracking-widest mb-2">Dias da semana</p>
                <div className="flex gap-1.5">
                  {WEEKDAYS.map((d) => {
                    const active = selectedDays.includes(d.value);
                    return (
                      <button
                        key={d.value} type="button" onClick={() => toggleDay(d.value)} title={d.label}
                        className={`flex-1 py-2 rounded-input text-xs font-medium transition-all active:scale-[0.95] ${active ? "bg-brand-primary text-on-primary" : "bg-[var(--material-control)] border border-[var(--color-border)] text-text-muted hover:text-text-primary hover:border-[var(--color-border-mid)]"}`}
                      >
                        {d.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-semibold text-text-muted uppercase tracking-widest block mb-1.5">Início</label>
                  <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]" />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-text-muted uppercase tracking-widest block mb-1.5">Fim</label>
                  <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]" />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-text-muted uppercase tracking-widest block mb-1.5">Duração (min)</label>
                  <input type="number" min={10} max={240} step={5} value={durationMin} onChange={(e) => setDurationMin(e.target.value)} className="w-full bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]" />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-text-muted uppercase tracking-widest block mb-1.5">Repetir por quantas semanas</label>
                <div className="flex items-center gap-2">
                  <input type="number" min={1} max={26} value={weeks} onChange={(e) => setWeeks(e.target.value)} className="w-20 bg-background border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-[var(--color-border-mid)]" />
                  <span className="text-xs text-text-muted">semana{parseInt(weeks || "0") === 1 ? "" : "s"} a partir de hoje</span>
                </div>
              </div>

              <div className="bg-[var(--material-card)] border border-[var(--color-hairline)] rounded-input px-3 py-2.5">
                <p className="text-[11px] text-text-muted">
                  Vai gerar <span className="text-text-primary font-semibold">{preview}</span> slot{preview === 1 ? "" : "s"} no total. Horários duplicados são ignorados.
                </p>
              </div>

              {error && <p className="text-xs text-danger bg-danger/10 border border-danger/30 rounded-input px-3 py-2">{error}</p>}
            </div>

            <footer className="px-5 py-3 border-t border-[var(--color-border)] flex gap-2">
              <button onClick={onClose} disabled={loading} className="flex-1 text-xs text-text-muted border border-[var(--color-border)] rounded-input py-2.5 hover:bg-[var(--material-card)] transition-colors disabled:opacity-50">
                Cancelar
              </button>
              <button onClick={generate} disabled={loading || preview === 0} className="flex-1 text-xs font-medium bg-brand-primary text-on-primary rounded-input py-2.5 disabled:opacity-50 transition-opacity">
                {loading ? "Gerando…" : `Criar ${preview} slot${preview === 1 ? "" : "s"}`}
              </button>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
