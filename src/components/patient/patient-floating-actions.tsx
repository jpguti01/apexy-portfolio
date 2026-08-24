'use client'

import { usePathname } from 'next/navigation'
import { VoiceFab } from '@/components/voice/voice-fab'
import { VisionFab } from '@/components/vision/vision-fab'
import { QuickAddToolbar } from '@/components/patient/quick-add/quick-add-toolbar'
import { FABStack, FABStackItem } from '@/components/patient/_primitives/fab-stack'

const FOCUS_ROUTES = [
  '/catalogo',
  '/treino',
  '/plano-profissional',
  '/especialistas',
  '/nutricionistas',
]

function startsWithRoute(pathname: string | null, route: string): boolean {
  return pathname === route || Boolean(pathname?.startsWith(`${route}/`))
}

export function PatientFloatingActions({ visionEnabled }: { visionEnabled: boolean }) {
  const pathname = usePathname()
  const todayMode = startsWithRoute(pathname, '/hoje')
  const focusMode = FOCUS_ROUTES.some((route) => startsWithRoute(pathname, route))
  const showVision = visionEnabled && todayMode
  const showVoice = !focusMode
  const showQuickAdd = !focusMode

  if (todayMode) {
    return <QuickAddToolbar unified visionEnabled={visionEnabled} externalTrigger />
  }

  if (!showVision && !showVoice && !showQuickAdd) return null

  return (
    <FABStack>
      {showVoice && (
        <FABStackItem priority={3} aria-label="Apex Voice">
          <VoiceFab />
        </FABStackItem>
      )}
      {showVision && (
        <FABStackItem priority={2} aria-label="Apex Vision">
          <VisionFab />
        </FABStackItem>
      )}
      {showQuickAdd && (
        <FABStackItem priority={1} aria-label="Quick Add">
          <QuickAddToolbar />
        </FABStackItem>
      )}
    </FABStack>
  )
}
