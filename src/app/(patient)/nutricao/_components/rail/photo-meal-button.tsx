import Link from 'next/link'
import { Camera } from 'lucide-react'

export function PhotoMealButton() {
  return (
    <Link
      href="/nutricao/foto"
      className="apex-card p-4 flex items-center justify-center gap-2 bg-brand-primary text-on-primary font-syne font-bold text-sm hover:opacity-90 transition"
    >
      <Camera size={14} />
      Foto → Refeição
    </Link>
  )
}
