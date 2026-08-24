import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { requirePortal } from '@/lib/auth/require'
import { listDoctorDrafts } from '@/lib/specialist-messages'
import { SpecialistMessagesQueue } from '../_components/specialist-messages-queue'

export const dynamic = 'force-dynamic'

export default async function SpecialistMessagesPage() {
  const { profile } = await requirePortal('doctor')
  const supabase = await createClient()

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()

  const drafts = doctor ? await listDoctorDrafts(supabase, doctor.id) : []

  return (
    <div data-design="2.0" className="max-w-4xl mx-auto px-6 py-6 space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href="/apex"
          className="text-text-muted hover:text-text-primary transition flex items-center gap-1 text-sm"
        >
          <ArrowLeft size={16} />
          Voltar pro Apex
        </Link>
      </div>

      <header className="space-y-1">
        <h1 className="font-syne text-3xl font-black text-text-primary">
          Mensagens proativas
        </h1>
        <p className="text-sm text-text-muted">
          Drafts gerados pela IA pra seus pacientes Master. Revise, edite e envie.
        </p>
      </header>

      <SpecialistMessagesQueue drafts={drafts} />
    </div>
  )
}
