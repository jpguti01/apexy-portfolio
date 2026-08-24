import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CpfForm } from "./cpf-form";

export default async function CpfPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles").select("cpf, role").eq("user_id", user.id).single();
  if (!profile || profile.role !== "patient") redirect("/login");
  if (profile.cpf) redirect("/conta");

  return (
    <div className="pt-10 md:pt-16 max-w-md mx-auto px-6">
      <h1 className="font-syne text-3xl font-extrabold text-text-primary mb-1">CPF</h1>
      <p className="text-sm text-text-muted mb-6">
        Precisamos do seu CPF para gerar a cobrança PIX da consulta.
      </p>
      <CpfForm />
    </div>
  );
}
