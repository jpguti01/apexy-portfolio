'use client'

// src/components/patient/tokens/token-balance-header.tsx
//
// Pílula com ícone + saldo de tokens, sempre visível no shell do paciente
// quando a flag `tokens_engagement_enabled` está on. Linka para o ledger
// em /conquistas/tokens. O número anima em spring quando muda — pequeno
// reforço visual quando uma transação acontece em background.

import Link from 'next/link'
import { Coins } from 'lucide-react'
import { motion } from 'framer-motion'
import { useTokenBalance } from './use-token-balance'

interface Props {
  initialBalance: number
  enabled: boolean
}

export function formatBalance(n: number): string {
  if (n >= 1000) {
    return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`
  }
  return n.toString()
}

export function TokenBalanceHeader({ initialBalance, enabled }: Props) {
  const balance = useTokenBalance(initialBalance)
  if (!enabled) return null

  return (
    <Link
      href="/conquistas/tokens"
      aria-label={`Saldo de tokens: ${balance}`}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[var(--material-control)] hover:bg-[var(--material-active)] border border-[var(--color-border)] transition-colors"
    >
      <Coins size={16} className="text-brand-teal" aria-hidden="true" />
      <motion.span
        key={balance}
        initial={{ scale: 1.3, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 22 }}
        className="text-sm font-medium tabular-nums text-text-primary"
      >
        {formatBalance(balance)}
      </motion.span>
    </Link>
  )
}
