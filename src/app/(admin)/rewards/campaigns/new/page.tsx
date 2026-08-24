import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requirePortal } from "@/lib/auth/require";
import { CampaignForm } from "../_components/campaign-form";

export default async function NewCampaignPage() {
  await requirePortal("admin");

  return (
    <div className="max-w-3xl mx-auto px-5 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/rewards/campaigns" className="text-text-muted hover:text-text-primary">
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Nova campanha</h1>
          <p className="text-sm text-text-muted">
            Configure janela, tipo de boost e banner. Doctors veem assim que você ativar.
          </p>
        </div>
      </div>

      <CampaignForm />
    </div>
  );
}
