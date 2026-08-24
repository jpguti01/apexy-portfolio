import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, History } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { listReviewsForPatient } from '@/lib/specialist/reviews'

export default async function HistoricoRevisoesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()
  if (!profile) redirect('/login')

  const { data: patient } = await supabase
    .from('patients')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle()
  if (!patient) redirect('/onboarding')

  const reviews = await listReviewsForPatient(supabase, patient.id, 100)

  return (
    <div className="max-w-2xl mx-auto px-6 pt-10 md:pt-16 pb-40">
      <Link href="/meu-plano" className="inline-flex items-center gap-2 text-sm text-text-muted hover:text-text-primary mb-6">
        <ArrowLeft size={16} /> Voltar ao plano
      </Link>

      <div className="flex items-center gap-3 mb-2">
        <History size={24} className="text-purple-400" />
        <h1 className="font-syne text-3xl font-extrabold text-text-primary">Histórico de revisões</h1>
      </div>
      <p className="text-sm text-text-muted mb-8">
        Cada vez que seu especialista ajusta o plano, fica registrado aqui.
      </p>

      {reviews.length === 0 ? (
        <div className="apex-card p-6 text-center">
          <p className="text-sm text-text-muted">Nenhuma revisão ainda.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="apex-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-text-primary leading-relaxed">{r.summary}</p>
                  <p className="text-[11px] text-text-faint mt-2">
                    {r.doctor_name ?? 'Especialista'} · {new Date(r.created_at).toLocaleDateString('pt-BR', {
                      day: '2-digit', month: 'long', year: 'numeric',
                    })}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
