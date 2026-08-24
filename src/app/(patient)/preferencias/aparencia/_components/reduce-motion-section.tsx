'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  initial: 'off' | 'on' | null
}

export function ReduceMotionSection({ initial }: Props) {
  const router = useRouter()
  const [value, setValue] = useState<'off' | 'on' | null>(initial)
  const [submitting, setSubmitting] = useState(false)

  const handleChange = async (newValue: 'off' | 'on' | null) => {
    setSubmitting(true)
    const res = await fetch('/api/aparencia/reduce-motion', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ value: newValue }),
    })
    setSubmitting(false)
    if (res.ok) {
      setValue(newValue)
      router.refresh()
    }
  }

  return (
    <section className="apex-card p-5 space-y-3">
      <h3 className="font-syne text-base font-extrabold text-text-primary">
        Reduzir movimento
      </h3>
      <p className="text-xs text-text-muted">
        Override da preferência do sistema. &quot;Seguir sistema&quot; usa o que o seu OS diz; &quot;Sempre on&quot; desliga animações; &quot;Sempre off&quot; liga animações mesmo se o sistema preferir reduzir.
      </p>
      <div className="space-y-2">
        {([
          { val: null as null, label: 'Seguir sistema (recomendado)' },
          { val: 'off' as const, label: 'Sempre on (animações ligadas)' },
          { val: 'on' as const, label: 'Sempre off (animações reduzidas)' },
        ]).map((opt) => (
          <label key={String(opt.val)} className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="reduce_motion"
              checked={value === opt.val}
              disabled={submitting}
              onChange={() => handleChange(opt.val)}
              className="cursor-pointer"
            />
            <span className="text-sm text-text-primary">{opt.label}</span>
          </label>
        ))}
      </div>
    </section>
  )
}
