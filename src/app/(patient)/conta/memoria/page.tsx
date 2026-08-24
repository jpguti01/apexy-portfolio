import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Brain } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { recallFacts } from "@/lib/apex/memory";
import { MemoryListClient } from "./_components/memory-list-client";
import { ApexMemoriesSection } from "./_components/apex-memories-section";

export const dynamic = "force-dynamic";

export default async function MemoriaPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!profile) redirect("/login");

  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();

  const facts = patient ? await recallFacts(supabase, patient.id, { limit: 200 }) : [];

  return (
    <div className="pb-40 pt-10 md:pt-16 max-w-2xl mx-auto px-6">
      <Link
        href="/conta"
        className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-brand-primary mb-6"
      >
        <ArrowLeft size={14} /> Voltar
      </Link>

      <div className="flex items-center gap-3 mb-1">
        <Brain size={24} className="text-brand-primary" />
        <h1 className="font-syne text-3xl font-extrabold text-text-primary">
          Memória do Apex
        </h1>
      </div>
      <p className="text-sm text-text-muted mb-6">
        Aqui ficam fatos persistentes que o Apex anotou nas conversas.
        Você pode esquecer qualquer um — afeta as próximas mensagens automaticamente.
      </p>

      <div className="bg-app-bg2 border border-border-subtle rounded-cardLg p-5 mb-6 text-xs text-text-muted">
        Esses fatos vêm de coisas que você compartilhou diretamente nas conversas
        (alergias, lesões, preferências, objetivos). O Apex usa pra não pedir
        que você repita toda vez. Você pode deletar a qualquer momento — direito
        garantido pela LGPD.
      </div>

      <MemoryListClient initialFacts={facts} />

      <ApexMemoriesSection />
    </div>
  );
}
