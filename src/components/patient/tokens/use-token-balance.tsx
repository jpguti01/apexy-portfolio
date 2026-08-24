'use client'

// src/components/patient/tokens/use-token-balance.tsx
//
// Hook que mantém o saldo de tokens do paciente sincronizado.
// Recebe um valor inicial vindo do server (sem waterfall) e refaz
// fetch a cada 30s. Não dispara fetch se o usuário não estiver
// autenticado (proteção contra calls em layouts pré-onboarding).

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const POLL_INTERVAL_MS = 30_000

export function useTokenBalance(initial: number): number {
  const [balance, setBalance] = useState(initial)

  useEffect(() => {
    let mounted = true
    const sb = createClient()

    async function refetch() {
      const {
        data: { user },
      } = await sb.auth.getUser()
      if (!user) return

      const { data } = await sb
        .from('patients')
        .select('tokens_balance, profiles!inner(user_id)')
        .eq('profiles.user_id', user.id)
        .maybeSingle()

      if (!mounted) return
      if (data && typeof data.tokens_balance === 'number') {
        setBalance(data.tokens_balance)
      }
    }

    const id = setInterval(() => {
      void refetch()
    }, POLL_INTERVAL_MS)
    void refetch()

    return () => {
      mounted = false
      clearInterval(id)
    }
  }, [])

  return balance
}
