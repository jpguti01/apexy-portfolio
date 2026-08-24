import { redirect } from "next/navigation";

export default function LegacyPatientTeamPage() {
  redirect("/especialistas#meus-profissionais");
}
