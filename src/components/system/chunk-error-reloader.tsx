'use client'

import { useEffect } from 'react'

/**
 * Skew-protection caseiro (grátis) — alternativa ao Skew Protection da Vercel,
 * que é gated no plano Pro.
 *
 * Problema: quando um deploy novo sobe, um usuário com a aba antiga aberta pode
 * pedir um chunk JS que o deploy novo removeu → `ChunkLoadError` / tela quebrada.
 * Este handler global detecta esse erro e recarrega a página UMA vez, buscando a
 * versão nova. Cobre o mesmo caso de dor do Skew Protection, sem custo.
 *
 * O Next.js já faz hard-reload quando o buildId muda em navegação client-side;
 * isto fecha a brecha dos imports dinâmicos (modais, componentes lazy) cujo
 * chunk foi removido pelo deploy.
 */
export function ChunkErrorReloader() {
  useEffect(() => {
    const THROTTLE_KEY = 'apex-chunk-reload-at'
    const THROTTLE_MS = 10_000

    const isChunkError = (text: string | undefined | null) =>
      !!text &&
      /ChunkLoadError|Loading chunk [\w-]+ failed|Failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed/i.test(
        text,
      )

    const maybeReload = (text: string | undefined | null) => {
      if (!isChunkError(text)) return
      // Guarda contra loop: se já recarregamos há <10s, o problema provavelmente
      // não é skew (rede/chunk genuinamente indisponível) e recarregar de novo
      // não resolve — evita reload infinito.
      const last = Number(sessionStorage.getItem(THROTTLE_KEY) || 0)
      if (Date.now() - last < THROTTLE_MS) return
      sessionStorage.setItem(THROTTLE_KEY, String(Date.now()))
      window.location.reload()
    }

    const onError = (e: ErrorEvent) => maybeReload(e.message || e.error?.message)
    const onRejection = (e: PromiseRejectionEvent) =>
      maybeReload(
        e.reason?.message ?? (typeof e.reason === 'string' ? e.reason : undefined),
      )

    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    return () => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [])

  return null
}
