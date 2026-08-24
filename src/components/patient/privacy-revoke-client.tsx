'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, X } from 'lucide-react'

type ConsentRecord = {
  id: string
  document_type: string
  document_version: string
  terms_accepted: Record<string, unknown>
  accepted_at: string
  revoked_at: string | null
}

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  termo_de_consentimento: 'Termo de Consentimento',
  politica_de_privacidade: 'Política de Privacidade',
  termos_de_uso: 'Termos de Uso',
}

const TERMS_ACCEPTED_LABELS: Record<string, string> = {
  physical: 'Dados físicos e corporais',
  activity: 'Histórico de atividade física',
  restrictions: 'Restrições e condições de saúde',
  nutrition: 'Preferências e restrições alimentares',
  contact: 'Contato via WhatsApp',
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function RevokeModal({
  record,
  onConfirm,
  onCancel,
  revoking,
}: {
  record: ConsentRecord
  onConfirm: () => void
  onCancel: () => void
  revoking: boolean
}) {
  const label = DOCUMENT_TYPE_LABELS[record.document_type] ?? record.document_type

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => !revoking && onCancel()}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.95, y: 8 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-app-bg2 border border-brand-red/30 rounded-cardLg p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle size={20} className="text-brand-red flex-shrink-0" />
            <h3 className="font-syne text-base font-extrabold text-text-primary">
              Revogar consentimento
            </h3>
          </div>
          <button
            onClick={onCancel}
            disabled={revoking}
            className="text-text-muted hover:text-text-primary transition-colors disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="bg-brand-red/10 border border-brand-red/20 rounded-card p-3 space-y-1">
          <p className="text-sm font-syne font-semibold text-brand-red">
            {label} v{record.document_version}
          </p>
          <p className="text-xs text-text-muted">
            Aceito em {formatDateTime(record.accepted_at)}
          </p>
        </div>

        <p className="text-sm text-text-primary">
          Ao revogar, o tratamento de dados amparado por este consentimento será
          interrompido. Funcionalidades como geração de plano alimentar, atendimento
          via WhatsApp e acompanhamento de composição corporal podem ser afetadas.
        </p>

        <p className="text-xs text-text-muted">
          Nos termos do{' '}
          <span className="font-semibold">art. 8º §5º da LGPD</span>, a revogação
          não afeta a licitude dos tratamentos realizados anteriormente com base
          neste consentimento.
        </p>

        <div className="flex gap-3 pt-1">
          <button
            onClick={onCancel}
            disabled={revoking}
            className="flex-1 py-3 rounded-cardLg border border-border-strong text-text-primary font-syne text-sm font-bold hover:bg-app-bg3 disabled:opacity-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={revoking}
            className="flex-1 py-3 rounded-cardLg bg-brand-red text-white font-syne text-sm font-bold hover:opacity-90 disabled:opacity-40 transition-opacity"
          >
            {revoking ? 'Revogando…' : 'Confirmar revogação'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

function ConsentCard({ record }: { record: ConsentRecord }) {
  const router = useRouter()
  const [modalOpen, setModalOpen] = useState(false)
  const [revoking, setRevoking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isRevoked = !!record.revoked_at
  const label = DOCUMENT_TYPE_LABELS[record.document_type] ?? record.document_type

  const terms = record.terms_accepted as Record<string, unknown>
  const acceptedTermKeys = Object.keys(terms).filter((k) => terms[k] === true)

  const handleRevoke = async () => {
    setRevoking(true)
    setError(null)
    try {
      const res = await fetch(`/api/consent/${record.id}`, { method: 'PATCH' })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        setError(j.error ?? 'Erro ao revogar. Tente novamente.')
        return
      }
      setModalOpen(false)
      router.refresh()
    } catch {
      setError('Erro de conexão. Tente novamente.')
    } finally {
      setRevoking(false)
    }
  }

  return (
    <>
      <div className="bg-app-bg2 border border-border-strong rounded-card p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-syne text-sm font-bold text-text-primary">{label}</p>
            <p className="text-xs text-text-muted mt-0.5">
              Versão {record.document_version} · aceito em {formatDateTime(record.accepted_at)}
            </p>
          </div>
          {isRevoked ? (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-brand-red/10 border border-brand-red/20 text-brand-red font-syne text-[10px] font-bold tracking-wide whitespace-nowrap flex-shrink-0">
              Revogado
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary font-syne text-[10px] font-bold tracking-wide whitespace-nowrap flex-shrink-0">
              Ativo
            </span>
          )}
        </div>

        {acceptedTermKeys.length > 0 && (
          <div className="space-y-1.5">
            <p className="font-syne text-[10px] font-bold tracking-[0.12em] uppercase text-text-muted">
              Cláusulas aceitas
            </p>
            <ul className="space-y-1">
              {acceptedTermKeys.map((key) => (
                <li key={key} className="text-xs text-text-muted flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-primary flex-shrink-0" />
                  {TERMS_ACCEPTED_LABELS[key] ?? key}
                </li>
              ))}
            </ul>
          </div>
        )}

        {isRevoked && record.revoked_at && (
          <p className="text-xs text-brand-red/80">
            Revogado em {formatDateTime(record.revoked_at)}
          </p>
        )}

        {error && (
          <p className="text-xs text-brand-red flex items-center gap-1.5">
            <AlertTriangle size={12} />
            {error}
          </p>
        )}

        <button
          onClick={() => setModalOpen(true)}
          disabled={isRevoked}
          className="w-full py-2.5 rounded-card border border-brand-red/30 text-brand-red font-syne text-xs font-bold hover:bg-brand-red/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          {isRevoked ? 'Consentimento revogado' : 'Revogar consentimento'}
        </button>
      </div>

      <AnimatePresence>
        {modalOpen && (
          <RevokeModal
            record={record}
            onConfirm={handleRevoke}
            onCancel={() => !revoking && setModalOpen(false)}
            revoking={revoking}
          />
        )}
      </AnimatePresence>
    </>
  )
}

export function ConsentList({ records }: { records: ConsentRecord[] }) {
  if (records.length === 0) {
    return (
      <div className="bg-app-bg2 border border-border-strong rounded-card p-6 text-center">
        <p className="text-sm text-text-muted">
          Nenhum registro de consentimento encontrado.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {records.map((record) => (
        <ConsentCard key={record.id} record={record} />
      ))}
    </div>
  )
}
