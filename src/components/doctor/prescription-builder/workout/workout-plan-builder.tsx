"use client";

import { useEffect, useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LibraryProvider } from "@/lib/prescription-builder/library-provider";
import { PlanConfigCard } from "../shared/plan-config-card";
import { PatientHistoryBanner } from "../shared/patient-history-banner";
import { TemplatesDropdown } from "../shared/templates-dropdown";
import { SessionCard, type Session } from "./session-card";
import { newExercise, uid, type Exercise } from "./types";
import { WORKOUT_TITLE_TEMPLATES } from "./catalogs";
import type { Tables } from "@/types/database";
import type { Tier } from "@/lib/tiers";

type SessionTemplate = Tables<"session_templates">;

interface Patient { id: string; profiles: { name: string } | { name: string }[] | null }

interface Props {
  doctorProfileId: string | null;
  patients: Patient[];
  preselectedPatientId?: string;
  mediaEnabled?: boolean;
  doctorTier?: Tier;
  smartBuilderEnabled?: boolean;
}

const toNum = (s: string) => { const v = parseFloat(s); return isNaN(v) ? 0 : v; };

function newSession(title = "Treino"): Session {
  return { _id: uid(), title, exercises: [], obs: "", showVolume: false, showObservations: false };
}

export function WorkoutPlanBuilder(props: Props) {
  return (
    <LibraryProvider kind="workout">
      <WorkoutPlanBuilderInner {...props} />
    </LibraryProvider>
  );
}

function WorkoutPlanBuilderInner({ doctorProfileId, patients, preselectedPatientId, mediaEnabled = false, doctorTier = "master", smartBuilderEnabled = false }: Props) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const router = useRouter();

  const [doctorRowId, setDoctorRowId] = useState<string | null>(null);
  useEffect(() => {
    if (!doctorProfileId) return;
    const supabase = createClient();
    supabase.from("doctors").select("id").eq("profile_id", doctorProfileId).maybeSingle()
      .then(({ data }) => setDoctorRowId(data?.id ?? null));
  }, [doctorProfileId]);

  const [patientId, setPatientId] = useState(preselectedPatientId ?? "");
  const [sourcePlanId, setSourcePlanId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [validFrom, setValidFrom] = useState(new Date().toISOString().split("T")[0]);
  const [validUntil, setValidUntil] = useState<string | null>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 60);
    return d.toISOString().split("T")[0];
  });

  const [sessions, setSessions] = useState<Session[]>([newSession("Treino")]);

  const [patientContraindications, setPatientContraindications] = useState<string[]>([]);
  useEffect(() => {
    if (!patientId) { setPatientContraindications([]); return; }
    const supabase = createClient();
    let cancelled = false;
    supabase
      .from("patients")
      .select("contraindications")
      .eq("id", patientId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) {
          const c = (data as { contraindications?: string[] | null } | null)?.contraindications ?? [];
          setPatientContraindications(c);
        }
      });
    return () => { cancelled = true; };
  }, [patientId]);

  function updateSession(i: number, s: Session) {
    setSessions((prev) => prev.map((x, idx) => (idx === i ? s : x)));
  }
  function removeSession(i: number) {
    setSessions((prev) => prev.filter((_, idx) => idx !== i));
  }
  function duplicateSession(i: number) {
    const original = sessions[i];
    const dup: Session = {
      ...original,
      _id: uid(),
      title: `${original.title} (cópia)`,
      exercises: original.exercises.map((e) => ({ ...e, _id: uid() })),
    };
    setSessions((prev) => [...prev.slice(0, i + 1), dup, ...prev.slice(i + 1)]);
  }

  function importFromTemplate(template: SessionTemplate) {
    const payload = template.payload as { exercises?: Array<Record<string, unknown>> };
    const exercises: Exercise[] = (payload.exercises ?? []).map((e) => newExercise({
      name: String(e.name ?? ""),
      sets: e.sets != null ? String(e.sets) : "3",
      reps: String(e.reps ?? "10-12"),
      rest_seconds: e.rest_seconds != null ? String(e.rest_seconds) : "60",
      weight_kg: e.weight_kg != null ? String(e.weight_kg) : "",
      notes: String(e.notes ?? ""),
      library_id: (e.library_id as string | null | undefined) ?? null,
      sourcedFromLibrary: true,
      expanded: false,
    }));
    setSessions((prev) => [...prev, { _id: uid(), title: template.name, exercises, obs: "", showVolume: false, showObservations: false }]);
  }

  async function importLastPlan(planId: string) {
    const supabase = createClient();
    setSourcePlanId(planId);
    const { data: priorEx } = await supabase
      .from("workout_plan_exercises")
      .select("name, sets, reps, rest_seconds, notes, library_id")
      .eq("plan_id", planId);
    if (!priorEx) return;

    const exercises: Exercise[] = priorEx.map((e) => newExercise({
      name: e.name,
      sets: e.sets != null ? String(e.sets) : "3",
      reps: e.reps ?? "10-12",
      rest_seconds: e.rest_seconds != null ? String(e.rest_seconds) : "60",
      notes: e.notes ?? "",
      library_id: (e as { library_id?: string | null }).library_id ?? null,
      sourcedFromLibrary: true,
      expanded: false,
    }));
    setSessions([{ _id: uid(), title: "Treino", exercises, obs: "", showVolume: false, showObservations: false }]);
    setTitle((t) => (t ? `${t} — clone` : "Plano importado — clone"));
  }

  function saveAsTemplate(session: Session) {
    const name = window.prompt("Nome do template:", session.title);
    if (!name?.trim()) return;
    if (!doctorRowId) { setSaveError("Doctor row não encontrado."); return; }

    const supabase = createClient();
    const payload = {
      exercises: session.exercises.map((e) => ({
        name: e.name,
        sets: toNum(e.sets) || null,
        reps: e.reps || null,
        rest_seconds: toNum(e.rest_seconds) || null,
        weight_kg: toNum(e.weight_kg) || null,
        notes: e.notes || null,
        library_id: e.library_id ?? null,
      })),
    };
    supabase.from("session_templates").insert({ doctor_id: doctorRowId, name: name.trim(), payload }).then(({ error }) => {
      if (error) setSaveError(`Erro: ${error.message}`);
      else { setSaved(true); setTimeout(() => setSaved(false), 2000); }
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!doctorProfileId) { setSaveError("Cadastro de especialista não encontrado."); return; }
    if (!patientId) { setSaveError("Selecione um paciente antes de salvar."); return; }
    if (!title.trim()) { setSaveError("Dê um título ao plano."); return; }
    setSaveError(null);

    const supabase = createClient();

    startTransition(async () => {
      const allExercises = sessions.flatMap((s) => s.exercises).filter((ex) => ex.name.trim());

      const { data: plan, error: planError } = await supabase
        .from("workout_plans")
        .insert({
          patient_id: patientId,
          created_by: doctorProfileId,
          title,
          description: null,
        })
        .select("id").single();

      if (planError || !plan) { setSaveError("Não foi possível salvar o plano."); return; }

      if (allExercises.length > 0) {
        const { error: exError } = await supabase.from("workout_plan_exercises").insert(
          allExercises.map((ex, i) => ({
            plan_id: plan.id,
            name: ex.name.trim(),
            sets: toNum(ex.sets) || null,
            reps: ex.reps || null,
            rest_seconds: toNum(ex.rest_seconds) || null,
            notes: ex.notes || null,
            sort_order: i,
            library_id: ex.library_id ?? null,
          }))
        );
        if (exError) { setSaveError("Plano criado, exercícios falharam. Tente novamente."); return; }
      }

      try {
        const res = await fetch("/api/prescricoes/plan-event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: "workout",
            plan_id: plan.id,
            change_type: sourcePlanId ? "updated" : "created",
            source_plan_id: sourcePlanId,
          }),
        });
        if (!res.ok) console.warn("[workout-plan-builder] plan notification failed", await res.text());
      } catch (err) {
        console.warn("[workout-plan-builder] plan notification failed", err);
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      setSourcePlanId(null);
      setTitle("");
      setSessions([newSession("Treino")]);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PlanConfigCard
        kind="workout"
        patients={patients}
        preselectedPatientId={preselectedPatientId}
        titleTemplates={WORKOUT_TITLE_TEMPLATES}
        patientId={patientId}
        title={title}
        validFrom={validFrom}
        validUntil={validUntil}
        defaultDays={60}
        onChange={(v) => {
          setPatientId(v.patientId);
          setTitle(v.title);
          setValidFrom(v.validFrom);
          setValidUntil(v.validUntil);
        }}
      />

      {patientId && (
        <PatientHistoryBanner patientId={patientId} kind="workout" onImport={importLastPlan} />
      )}

      {sessions.map((s, i) => (
        <SessionCard
          key={s._id}
          session={s}
          onChange={(updated) => updateSession(i, updated)}
          onRemove={() => removeSession(i)}
          onDuplicate={() => duplicateSession(i)}
          onSaveAsTemplate={() => saveAsTemplate(s)}
          canRemove={sessions.length > 1}
          mediaEnabled={mediaEnabled}
          doctorTier={doctorTier}
          smartBuilderEnabled={smartBuilderEnabled}
          patientContraindications={patientContraindications}
        />
      ))}

      <button
        type="button"
        onClick={() => setSessions((prev) => [...prev, newSession(`Treino ${String.fromCharCode(65 + prev.length)}`)])}
        className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-[var(--color-border-mid)] rounded-card text-sm text-text-muted hover:text-[#A855F7] hover:border-[#A855F7]/30 transition-colors"
      >
        <Plus size={14} /> Adicionar sessão
      </button>

      <TemplatesDropdown
        kind="workout"
        doctorId={doctorRowId}
        onPick={(t) => importFromTemplate(t as SessionTemplate)}
      />

      {saveError && (
        <p className="text-xs text-danger bg-danger/10 border border-danger/30 rounded-input px-3 py-2">{saveError}</p>
      )}

      <button
        type="submit"
        disabled={isPending || saved || !patientId || !title}
        className="w-full py-2.5 rounded-input text-sm font-medium bg-[#A855F7] text-white disabled:opacity-50"
      >
        {saved ? "✓ Plano criado!" : isPending ? "Salvando…" : "Criar plano de treino"}
      </button>
    </form>
  );
}
