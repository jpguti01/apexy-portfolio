'use client'

import { useCallback, useEffect, useState } from 'react'

export type PushPermission = 'default' | 'granted' | 'denied' | 'unsupported'
export type PushState = 'unknown' | 'idle' | 'subscribing' | 'subscribed' | 'error'

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - base64String.length % 4) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; ++i) out[i] = raw.charCodeAt(i)
  return out
}

export function usePushSubscription() {
  const [permission, setPermission] = useState<PushPermission>('default')
  const [state, setState] = useState<PushState>('unknown')

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setPermission('unsupported')
      return
    }
    setPermission(Notification.permission as PushPermission)
    setState('idle')
  }, [])

  const subscribe = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (permission === 'unsupported') return { ok: false, error: 'unsupported' }

    setState('subscribing')

    try {
      const perm = await Notification.requestPermission()
      setPermission(perm as PushPermission)
      if (perm !== 'granted') {
        setState('idle')
        return { ok: false, error: 'permission_denied' }
      }

      const reg = await navigator.serviceWorker.ready
      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
      if (!vapidKey) {
        setState('error')
        return { ok: false, error: 'vapid_not_configured' }
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey) as BufferSource,
      })

      const subJson = sub.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } }

      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          endpoint: subJson.endpoint,
          keys: { p256dh: subJson.keys?.p256dh, auth: subJson.keys?.auth },
          userAgent: navigator.userAgent,
        }),
      })

      if (!res.ok) {
        setState('error')
        return { ok: false, error: 'api_failed' }
      }

      setState('subscribed')
      return { ok: true }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'unknown'
      console.error('[push] subscribe error', err)
      setState('error')
      return { ok: false, error: message }
    }
  }, [permission])

  return { permission, state, subscribe }
}
