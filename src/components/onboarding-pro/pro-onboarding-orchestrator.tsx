'use client'

import { useCallback, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { ProWelcomeScreen } from './screens/welcome-screen'
import { ProVerifyCouncilScreen } from './screens/verify-council-screen'
import { ProAboutScreen } from './screens/about-screen'
import { ProPricingScreen } from './screens/pricing-screen'
import { ProLiveScreen } from './screens/live-screen'
import { DEFAULT_PRO_FORM, SPECIALTY_OPTIONS_FALLBACK, type ProForm, type SpecialtyOption } from './types'

interface OrchestratorProps {
  /** Optional partial overrides for the starting form state (server-side prefill). */
  initialForm?: Partial<ProForm>
  /** Specialty tags fetched server-side, filtered by the doctor's specialty. */
  specialtyOptions?: SpecialtyOption[]
}

export function ProOnboardingOrchestrator({
  initialForm,
  specialtyOptions,
}: OrchestratorProps = {}) {
  const options = specialtyOptions && specialtyOptions.length > 0 ? specialtyOptions : SPECIALTY_OPTIONS_FALLBACK
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<ProForm>({ ...DEFAULT_PRO_FORM, ...initialForm })

  const setField = useCallback(
    <K extends keyof ProForm>(key: K, value: ProForm[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }))
    },
    [],
  )

  const next = useCallback(() => setStep((s) => Math.min(5, s + 1)), [])
  const back = useCallback(() => setStep((s) => Math.max(1, s - 1)), [])

  async function finish() {
    // Persistence happens via the API route below; orchestrator only sends.
    const res = await fetch('/api/onboarding-pro/finish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(data.error ?? 'Falha ao ativar perfil')
    }
  }

  return (
    <AnimatePresence mode="wait">
      {step === 1 && <ProWelcomeScreen key="welcome" onNext={next} />}
      {step === 2 && (
        <ProVerifyCouncilScreen
          key="verify"
          form={form}
          setField={setField}
          onNext={next}
          onBack={back}
        />
      )}
      {step === 3 && (
        <ProAboutScreen
          key="about"
          form={form}
          setField={setField}
          onNext={next}
          onBack={back}
          specialtyOptions={options}
        />
      )}
      {step === 4 && (
        <ProPricingScreen
          key="pricing"
          form={form}
          setField={setField}
          onNext={next}
          onBack={back}
        />
      )}
      {step === 5 && <ProLiveScreen key="live" form={form} onFinish={finish} />}
    </AnimatePresence>
  )
}
