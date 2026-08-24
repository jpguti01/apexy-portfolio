import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function LegacySpecialistDetailPage({
  params,
}: {
  params: Promise<{ doctor_id: string }>;
}) {
  const { doctor_id: doctorId } = await params;
  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from("doctors")
    .select("public_slug")
    .eq("id", doctorId)
    .maybeSingle();

  redirect(
    doctor?.public_slug
      ? `/nutricionistas/${doctor.public_slug}`
      : "/especialistas#encontrar",
  );
}
