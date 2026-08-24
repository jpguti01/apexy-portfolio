'use client'

import { useEffect, useRef } from 'react'

/**
 * Fires POST /api/cockpit/intro-seen exactly once after first render.
 * Used to mark the patient as having seen the intro animation.
 */
export function CockpitIntroAck() {
  const fired = useRef(false)
  useEffect(() => {
    if (fired.current) return
    fired.current = true
    fetch('/api/cockpit/intro-seen', { method: 'POST' }).catch(() => {})
  }, [])
  return null
}
