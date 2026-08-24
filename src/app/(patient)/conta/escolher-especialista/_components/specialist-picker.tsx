"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Briefcase, Check, Loader2, Search, Sparkles, UserCircle, X } from "lucide-react";
import { assignMasterSpecialists } from "../_actions";
import { cn } from "@/lib/utils";

export interface SpecialistCandidate {
  id: string;
  name: string;
  avatar_url: string | null;
  user_id: string;
  specialty: string;
  tagline: string | null;
  bio: string | null;
  years_experience: number | null;
  slots_left: number;
}

interface Props {
  candidates: SpecialistCandidate[];
  requiredCount?: number;
  existingCount?: number;
  totalCount?: number;
}

const SPECIALTY_LABELS: Record<string, string> = {
  nutricionista: "Nutricionista",
  medico: "Medico",
  personal: "Personal Trainer",
  fisioterapeuta: "Fisioterapeuta",
  psicologo: "Psicologo",
  general: "Especialista",
};

export function SpecialistPicker({ candidates, requiredCount = 2, existingCount = 0, totalCount = 2 }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filterSpecialty, setFilterSpecialty] = useState<string>("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirming, setConfirming] = useState<SpecialistCandidate[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const specialtyOptions = useMemo(() => {
    const set = new Set(candidates.map((c) => c.specialty));
    return Array.from(set);
  }, [candidates]);

  const filtered = useMemo(() => {
    return candidates.filter((c) => {
      if (filterSpecialty && c.specialty !== filterSpecialty) return false;
      if (query.trim().length > 0) {
        const q = query.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          (c.tagline ?? "").toLowerCase().includes(q) ||
          (c.bio ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [candidates, query, filterSpecialty]);

  const selectedCandidates = useMemo(
    () => candidates.filter((candidate) => selectedIds.includes(candidate.id)),
    [candidates, selectedIds],
  );
  const selectedTotal = existingCount + selectedIds.length;
  const isCompletingDuo = existingCount > 0;

  function toggleCandidate(candidate: SpecialistCandidate) {
    setError(null);
    setSelectedIds((current) => {
      if (current.includes(candidate.id)) return current.filter((id) => id !== candidate.id);
      if (current.length >= requiredCount) return [...current.slice(1), candidate.id];
      return [...current, candidate.id];
    });
  }

  function handleConfirm(doctors: SpecialistCandidate[]) {
    setError(null);
    startTransition(async () => {
      const result = await assignMasterSpecialists(doctors.map((doctor) => doctor.id));
      if (!result.ok) {
        setError(translateError(result.error));
        return;
      }
      router.push("/conta");
    });
  }

  if (candidates.length === 0) {
    return (
      <div className="bg-[var(--material-card)] border border-[var(--color-border)] rounded-cardLg p-8 text-center">
        <UserCircle size={32} className="mx-auto mb-3 text-text-muted" />
        <p className="font-syne font-bold text-text-primary mb-1">Nenhum especialista com vaga</p>
        <p className="text-sm text-text-muted max-w-md mx-auto mb-4">
          Todos os especialistas Master Duo estao lotados no momento. Nossa equipe entrara em
          contato em ate 7 dias com uma recomendacao manual.
        </p>
        <Link
          href="/conta"
          className="inline-flex items-center justify-center text-xs font-semibold text-brand-primary hover:opacity-80"
        >
          Voltar pra Conta
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome, especialidade ou bio..."
            className="w-full pl-9 pr-3 py-2.5 bg-[var(--material-card)] border border-[var(--color-border)] rounded-input text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary-soft-40 outline-none transition-colors"
          />
        </div>
        {specialtyOptions.length > 1 && (
          <select
            value={filterSpecialty}
            onChange={(e) => setFilterSpecialty(e.target.value)}
            className="px-3 py-2.5 bg-[var(--material-card)] border border-[var(--color-border)] rounded-input text-sm text-text-primary outline-none focus:border-brand-primary-soft-40 transition-colors"
          >
            <option value="">Todas as especialidades</option>
            {specialtyOptions.map((specialty) => (
              <option key={specialty} value={specialty}>
                {SPECIALTY_LABELS[specialty] ?? specialty}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="rounded-card border border-brand-primary-soft-30 bg-brand-primary-soft-5 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-syne text-sm font-extrabold text-text-primary">
              {isCompletingDuo
                ? "Escolha mais 1 especialista para concluir o Master Duo"
                : "Escolha 2 especialistas para ativar o Master Duo"}
            </p>
            <p className="mt-1 text-xs text-text-muted">
              {isCompletingDuo
                ? "Voce ja tem um acompanhamento ativo. Selecione o segundo profissional complementar."
                : "Selecione uma dupla complementar. Exemplo: nutricionista + personal, ou outro par que combine com seu objetivo."}
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-brand-primary-soft-30 px-3 py-1 text-xs font-bold text-brand-primary">
            {selectedTotal}/{totalCount} selecionados
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 && (
          <p className="text-sm text-text-muted text-center py-8">
            Nenhum especialista combina com os filtros aplicados.
          </p>
        )}
        {filtered.map((candidate) => {
          const isSelected = selectedIds.includes(candidate.id);

          return (
            <button
              key={candidate.id}
              type="button"
              onClick={() => toggleCandidate(candidate)}
              className={cn(
                "w-full text-left bg-[var(--material-card)] border rounded-cardLg p-5 transition-all hover:border-brand-primary-soft-40",
                isSelected
                  ? "border-brand-primary-soft-60 shadow-[0_0_32px_-20px_rgb(212_245_106)]"
                  : "border-[var(--color-border)]",
              )}
            >
              <div className="flex items-start gap-4">
                {candidate.avatar_url ? (
                  <img
                    src={candidate.avatar_url}
                    alt={candidate.name}
                    className="w-16 h-16 rounded-full object-cover border-2 border-brand-primary-soft-30 flex-shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-brand-primary-soft-10 border-2 border-brand-primary-soft-30 flex items-center justify-center flex-shrink-0">
                    <UserCircle size={32} className="text-brand-primary" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <p className="font-syne font-extrabold text-text-primary">{candidate.name}</p>
                    <span className="rounded-full bg-brand-primary-soft-15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-primary">
                      {SPECIALTY_LABELS[candidate.specialty] ?? candidate.specialty}
                    </span>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-on-primary">
                        <Check size={10} />
                        Selecionado
                      </span>
                    )}
                  </div>
                  {candidate.tagline && (
                    <p className="mb-1 line-clamp-1 text-sm text-text-primary">{candidate.tagline}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted">
                    {candidate.years_experience !== null && candidate.years_experience > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Briefcase size={11} />
                        {candidate.years_experience} {candidate.years_experience === 1 ? "ano" : "anos"}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-brand-primary">
                      <Sparkles size={11} />
                      {candidate.slots_left} {candidate.slots_left === 1 ? "vaga disponivel" : "vagas disponiveis"}
                    </span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {error && (
        <p className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-input px-3 py-2">
          {error}
        </p>
      )}

      <div className="sticky bottom-4 z-10 rounded-cardLg border border-[var(--color-border)] bg-[var(--color-bg2)]/95 p-3 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <p className="font-syne text-sm font-extrabold text-text-primary">Seu time Master Duo</p>
            <p className="mt-1 truncate text-xs text-text-muted">
              {selectedCandidates.length > 0
                ? selectedCandidates.map((candidate) => candidate.name).join(" + ")
                : isCompletingDuo
                  ? "Marque o segundo especialista para continuar."
                  : "Marque dois especialistas para continuar."}
            </p>
          </div>
          <button
            type="button"
            disabled={selectedCandidates.length < requiredCount}
            onClick={() => setConfirming(selectedCandidates)}
            className="inline-flex items-center justify-center rounded-input bg-gradient-primary px-5 py-3 font-syne text-xs font-bold text-on-primary transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isCompletingDuo ? "Confirmar especialista" : "Confirmar dupla"}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {confirming && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={() => !isPending && setConfirming(null)}
          >
            <div className="absolute inset-0 bg-black/80 backdrop-blur-md" />
            <motion.div
              initial={{ y: 8, scale: 0.97 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 8, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg bg-[var(--color-bg2)] border border-[var(--color-border)] rounded-cardLg shadow-2xl p-6"
            >
              <button
                onClick={() => setConfirming(null)}
                disabled={isPending}
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center text-text-muted transition-colors hover:text-text-primary disabled:opacity-40"
                aria-label="Fechar"
              >
                <X size={16} />
              </button>

              <p className="font-syne text-[10px] font-bold uppercase tracking-[0.16em] text-brand-primary">
                Master Duo
              </p>
              <h2 className="mt-1 font-syne text-2xl font-extrabold text-text-primary">
                {isCompletingDuo ? "Confirmar especialista" : "Confirmar sua dupla"}
              </h2>
              <p className="mt-1 text-sm text-text-muted">
                {isCompletingDuo
                  ? "A Apex vai completar seu Master Duo mantendo cada acompanhamento auditavel."
                  : "A Apex vai criar dois acompanhamentos auditaveis no mesmo plano: um para cada especialista."}
              </p>

              <div className="mt-5 space-y-3">
                {confirming.map((doctor) => (
                  <div
                    key={doctor.id}
                    className="flex items-center gap-3 rounded-input border border-[var(--color-border)] bg-[var(--material-card)] p-3"
                  >
                    {doctor.avatar_url ? (
                      <img
                        src={doctor.avatar_url}
                        alt={doctor.name}
                        className="h-12 w-12 rounded-full border-2 border-brand-primary-soft-30 object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-brand-primary-soft-30 bg-brand-primary-soft-10">
                        <UserCircle size={26} className="text-brand-primary" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-syne text-sm font-extrabold text-text-primary">{doctor.name}</p>
                      <p className="text-xs text-text-muted">
                        {SPECIALTY_LABELS[doctor.specialty] ?? doctor.specialty}
                      </p>
                    </div>
                    {doctor.user_id && (
                      <Link
                        href={`/atleta/${doctor.user_id}`}
                        target="_blank"
                        className="text-[11px] font-semibold text-brand-primary hover:opacity-80"
                      >
                        Perfil
                      </Link>
                    )}
                  </div>
                ))}
              </div>

              <div className="my-5 rounded-input border border-brand-primary-soft-20 bg-brand-primary-soft-5 p-3">
                <p className="mb-1 text-xs font-semibold text-text-primary">Confirmando, voce tera:</p>
                <ul className="space-y-1 text-xs text-text-muted">
                  <li>2 especialistas dedicados, cada um com fila e repasse proprio.</li>
                  <li>Agenda, chat, revisoes e plano conectados ao seu objetivo.</li>
                  <li>Troca no proximo ciclo sem custo, ou troca antecipada com taxa de atendimento em curso.</li>
                </ul>
              </div>

              {error && (
                <p className="mb-3 rounded-input border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
                  {error}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirming(null)}
                  disabled={isPending}
                  className="flex-1 rounded-input border border-[var(--color-border)] py-2.5 text-center text-xs font-bold text-text-muted transition-colors hover:bg-[var(--material-active)] disabled:opacity-50"
                >
                  Revisar escolha
                </button>
                <button
                  onClick={() => handleConfirm(confirming)}
                  disabled={isPending}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-input bg-gradient-primary py-2.5 text-xs font-bold text-on-primary transition-opacity disabled:opacity-50"
                >
                  {isPending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                  {isPending ? "Confirmando..." : isCompletingDuo ? "Concluir Master Duo" : "Ativar Master Duo"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function translateError(code: string | undefined): string {
  switch (code) {
    case "unauthorized":
      return "Sessao expirou. Recarregue a pagina.";
    case "no_patient":
      return "Conta de paciente nao encontrada.";
    case "not_master_tier":
      return "Voce nao esta no plano Master Duo.";
    case "choose_two_specialists":
      return "Escolha os especialistas necessarios para ativar o Master Duo.";
    case "already_assigned":
      return "Voce ja tem dois especialistas atribuidos.";
    case "doctor_not_found":
      return "Um dos especialistas nao esta disponivel.";
    case "doctor_not_accepting":
      return "Um dos especialistas nao esta aceitando novos pacientes.";
    case "doctor_at_capacity":
      return "Um dos especialistas acabou de ficar sem vagas. Escolha outra dupla.";
    default:
      return code ?? "Erro ao confirmar. Tente novamente.";
  }
}
