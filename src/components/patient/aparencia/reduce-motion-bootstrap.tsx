'use client'

import { useEffect } from 'react'

interface Props {
  override: 'off' | 'on' | null
}

export function ReduceMotionBootstrap({ override }: Props) {
  useEffect(() => {
    if (typeof document === 'undefined') return
    if (override === null) {
      document.documentElement.removeAttribute('data-reduce-motion')
    } else if (override === 'on') {
      document.documentElement.setAttribute('data-reduce-motion', 'true')
    } else {
      document.documentElement.setAttribute('data-reduce-motion', 'false')
    }
  }, [override])
  return null
}
