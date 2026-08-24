import type { Metadata } from 'next'
import { requirePortal } from '@/lib/auth/require'
import { StudioScreen } from '@/components/doctor/studio/studio-screen'

export const metadata: Metadata = {
  title: 'Apex Studio · Apexy',
  description: 'Grave 30 segundos e a IA edita, legenda e gera 5 reels prontos pra publicar.',
}

export const dynamic = 'force-dynamic'

export default async function StudioPage() {
  await requirePortal('doctor')
  return <StudioScreen />
}
