import type { ApexUserContext, SupabaseAdminClient } from "../types";
import { untyped } from "@/lib/supabase/untyped";

export async function buildPatientContext(
  patientId: string,
  user: ApexUserContext,
  supabase: SupabaseAdminClient,
): Promise<string | null> {
  const { data: patient } = await supabase.from("patients")
    .select(`id, birth_date, sex, goal, current_weight_kg, height_cm, subscription_tier, nutrition_goal, activity_level, assigned_doctor_id, profiles!patients_profile_id_fkey (name)`)
    .eq("id", patientId).single();

  if (!patient) return null;
  // Doctor só vê seus pacientes; admin vê qualquer um
  if (user.role === "doctor" && user.doctorId && patient.assigned_doctor_id !== user.doctorId) return null;

  const prof = Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles;
  const name = (prof as { name?: string } | null)?.name ?? "Paciente";
  const age = patient.birth_date ? Math.floor((Date.now() - new Date(patient.birth_date).getTime()) / (1000 * 60 * 60 * 24 * 365.25)) : null;

  const today = new Date().toISOString().split("T")[0];
  const hormoneDb = untyped(supabase);
  const [{ data: lastBodyComp }, { data: lastCheckin }, { data: activePlans }, { data: anamnese }, { data: recentExams }, { data: keyMemories }, hormoneProfileResult, hormoneTherapiesResult, hormoneCheckinResult] = await Promise.all([
    supabase.from("body_compositions").select("recorded_at, weight_kg, body_fat_pct, muscle_mass_kg").eq("patient_id", patientId).order("recorded_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("daily_checkins").select("date, weight_kg, mood, trained").eq("patient_id", patientId).order("date", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("nutrition_plans").select("title, valid_from, valid_until").eq("patient_id", patientId).or(`valid_until.is.null,valid_until.gte.${today}`).order("valid_from", { ascending: false }).limit(3),
    supabase.from("anamneses").select("allergies, medications, food_aversions, habits_sleep, chief_complaint").eq("patient_id", patientId).order("recorded_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("lab_exams").select("exam_date, lab_name, results, notes").eq("patient_id", patientId).order("exam_date", { ascending: false }).limit(3),
    // Memórias persistentes high-importance (>=4) entram no contexto sempre —
    // contraindicações e metas críticas têm que estar disponíveis sem precisar
    // de tool call. Memórias 1-3 estão atrás de `consultar_memoria_paciente`.
    supabase.from("apex_patient_memory")
      .select("kind, content, importance, tags")
      .eq("patient_id", patientId)
      .is("archived_at", null)
      .gte("importance", 4)
      .order("importance", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(8),
    hormoneDb.from("hormone_care_profiles").select("pathway, medical_supervision, fertility_goal, sports_context, competitive_athlete")
      .eq("patient_id", patientId).maybeSingle(),
    hormoneDb.from("hormone_therapies").select("name, category, route, dose_value, dose_unit, frequency_label, medically_prescribed")
      .eq("patient_id", patientId).eq("active", true).order("created_at", { ascending: false }).limit(10),
    hormoneDb.from("hormone_checkins").select("checkin_date, energy, mood, recovery, systolic_bp, diastolic_bp, symptoms")
      .eq("patient_id", patientId).order("checkin_date", { ascending: false }).limit(1).maybeSingle(),
  ]);

  const lines: string[] = [`# Contexto do paciente`, `- ID: ${patientId}`, `- Nome: ${name}`];
  if (age !== null) lines.push(`- Idade: ${age} anos`);
  if (patient.sex) lines.push(`- Sexo: ${patient.sex}`);
  if (patient.height_cm) lines.push(`- Altura: ${patient.height_cm} cm`);
  if (patient.goal) lines.push(`- Objetivo: ${patient.goal}`);
  if (lastCheckin) {
    const parts: string[] = [`Último check-in (${lastCheckin.date})`];
    if (lastCheckin.weight_kg) parts.push(`${lastCheckin.weight_kg}kg`);
    lines.push(`- ${parts.join(" · ")}`);
  }
  if (lastBodyComp) {
    const parts: string[] = [`Última composição (${lastBodyComp.recorded_at})`];
    if (lastBodyComp.weight_kg) parts.push(`${lastBodyComp.weight_kg}kg`);
    if (lastBodyComp.body_fat_pct) parts.push(`${lastBodyComp.body_fat_pct}% gordura`);
    lines.push(`- ${parts.join(" · ")}`);
  }
  if (activePlans && activePlans.length > 0) lines.push(`- Planos ativos: ${activePlans.map((p) => p.title).join("; ")}`);
  if (anamnese) {
    if (anamnese.allergies) lines.push(`- Alergias: ${anamnese.allergies}`);
    if (anamnese.medications) lines.push(`- Medicamentos: ${anamnese.medications}`);
    if (anamnese.chief_complaint) lines.push(`- Queixa principal: ${anamnese.chief_complaint}`);
  }

  const hormoneProfile = hormoneProfileResult.data as {
    pathway: string; medical_supervision: boolean; fertility_goal: string; sports_context: string; competitive_athlete: boolean;
  } | null;
  const hormoneTherapies = (hormoneTherapiesResult.data ?? []) as Array<{
    name: string; category: string; route: string; dose_value: number | null; dose_unit: string | null;
    frequency_label: string | null; medically_prescribed: boolean;
  }>;
  const hormoneCheckin = hormoneCheckinResult.data as {
    checkin_date: string; energy: number | null; mood: number | null; recovery: number | null;
    systolic_bp: number | null; diastolic_bp: number | null; symptoms: string[];
  } | null;

  if (hormoneProfile) {
    lines.push(`\n## Acompanhamento hormonal — DADOS DECLARADOS, NÃO PRESCRIÇÃO`);
    lines.push(`- Trilha: ${hormoneProfile.pathway}`);
    lines.push(`- Contexto esportivo: ${hormoneProfile.sports_context}`);
    lines.push(`- Supervisão médica declarada: ${hormoneProfile.medical_supervision ? "sim" : "não"}`);
    lines.push(`- Fertilidade: ${hormoneProfile.fertility_goal}`);
    if (hormoneProfile.competitive_athlete) lines.push(`- Atleta sujeito a regras antidopagem`);
    for (const therapy of hormoneTherapies) {
      const dose = therapy.dose_value != null ? ` · relato ${therapy.dose_value} ${therapy.dose_unit ?? ""}` : "";
      const frequency = therapy.frequency_label ? ` · ${therapy.frequency_label}` : "";
      lines.push(`- Registro ativo: ${therapy.name} (${therapy.category}, ${therapy.route})${dose}${frequency} · prescrita declarada: ${therapy.medically_prescribed ? "sim" : "não"}`);
    }
    if (hormoneCheckin) {
      const bp = hormoneCheckin.systolic_bp && hormoneCheckin.diastolic_bp
        ? ` · PA ${hormoneCheckin.systolic_bp}/${hormoneCheckin.diastolic_bp}` : "";
      const symptoms = hormoneCheckin.symptoms.length ? ` · sintomas: ${hormoneCheckin.symptoms.join(", ")}` : "";
      lines.push(`- Último check-in hormonal (${hormoneCheckin.checkin_date}): energia ${hormoneCheckin.energy ?? "?"}/5 · humor ${hormoneCheckin.mood ?? "?"}/5 · recuperação ${hormoneCheckin.recovery ?? "?"}/5${bp}${symptoms}`);
    }
    lines.push(`> Não use os registros acima para recomendar dose, frequência, ciclo ou TPC. Consulte as diretrizes hormonais antes de responder.`);
  }

  // Últimos 3 exames laboratoriais. `results` é JSON livre — pega os primeiros
  // 8 marcadores pra dar contexto sem inundar a janela. Apex usa isso pra
  // responder "interpretar exame" sem o doctor precisar colar manualmente.
  if (recentExams && recentExams.length > 0) {
    lines.push(`\n## Exames laboratoriais recentes`);
    for (const exam of recentExams) {
      const labLabel = exam.lab_name ? ` (${exam.lab_name})` : "";
      lines.push(`- ${exam.exam_date}${labLabel}`);
      const r = exam.results;
      if (r && typeof r === "object" && !Array.isArray(r)) {
        const entries = Object.entries(r as Record<string, unknown>).slice(0, 8);
        for (const [k, v] of entries) {
          const valStr = typeof v === "object" ? JSON.stringify(v).slice(0, 60) : String(v);
          lines.push(`  · ${k}: ${valStr}`);
        }
        const total = Object.keys(r).length;
        if (total > 8) lines.push(`  · ...(+${total - 8} marcadores)`);
      } else if (Array.isArray(r)) {
        lines.push(`  · ${r.length} marcadores registrados`);
      }
      if (exam.notes) lines.push(`  · notas: ${exam.notes.slice(0, 120)}`);
    }
  }

  // Memórias persistentes high-importance — crítico que o agente já comece
  // a conversa sabendo dessas. Contraindicações, metas, padrões mapeados.
  if (keyMemories && keyMemories.length > 0) {
    lines.push(`\n## Memórias-chave registradas (importância 4-5)`);
    for (const m of keyMemories) {
      const tagsStr = Array.isArray(m.tags) && m.tags.length > 0 ? ` [${m.tags.join(", ")}]` : "";
      lines.push(`- **${m.kind}**: ${m.content}${tagsStr}`);
    }
    lines.push(`> Use \`consultar_memoria_paciente\` pra recuperar memórias de menor importância (1-3) quando necessário.`);
  }

  return lines.join("\n");
}
