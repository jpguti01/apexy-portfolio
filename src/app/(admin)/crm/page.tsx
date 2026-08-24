import { createClient } from "@/lib/supabase/server";
import { KanbanBoard } from "@/components/admin/kanban-board";
import { getDemoIds, pgInList } from "@/lib/admin/demo-filter";

// CRM pipeline stages mapped to appointment statuses
// We treat "pre_reservado" as lead stage, escalating through payment to confirmed

export default async function CrmPage() {
  const supabase = await createClient();
  const demo = await getDemoIds(supabase);
  const demoDoctorList = pgInList(demo.doctorIds);
  const demoPatientList = pgInList(demo.patientIds);

  // Fetch all appointments with patient + doctor info — exclude demo doctors
  let apptQuery = supabase
    .from("appointments")
    .select(
      `
      id, type, status, notes, created_at,
      patients!appointments_patient_id_fkey (
        id, goal,
        profiles!patients_profile_id_fkey (name, phone)
      ),
      doctors!appointments_doctor_id_fkey (
        profiles!doctors_profile_id_fkey (name)
      ),
      payments (status, amount, abacatepay_link)
    `
    )
    .order("created_at", { ascending: false });
  if (demoDoctorList) apptQuery = apptQuery.not("doctor_id", "in", demoDoctorList);
  const { data: appointments } = await apptQuery;

  const patientIdsWithAppts = new Set(
    appointments?.map((a) => {
      const p = Array.isArray(a.patients) ? a.patients[0] : a.patients;
      return p?.id;
    }) ?? []
  );

  // Raw leads — exclude demo patients (assigned_doctor_id já cobriria os com
  // doctor demo, mas filtrar por patient_id é mais seguro pra leads sem doctor)
  let patientsQuery = supabase
    .from("patients")
    .select(`id, goal, created_at, profiles!patients_profile_id_fkey (name, phone)`)
    .order("created_at", { ascending: false });
  if (demoPatientList) patientsQuery = patientsQuery.not("id", "in", demoPatientList);
  const { data: allPatients } = await patientsQuery;

  const rawLeads = (allPatients ?? []).filter(
    (p) => !patientIdsWithAppts.has(p.id)
  );

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary">CRM</h1>
        <p className="text-sm text-text-muted mt-1">Pipeline de pacientes e leads</p>
      </div>

      <KanbanBoard appointments={appointments ?? []} rawLeads={rawLeads} />
    </div>
  );
}
