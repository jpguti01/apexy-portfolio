'use client'

// Specialist-side cockpit grid — renderiza placeholder tiles dos painéis do
// paciente com nomes simbólicos (não o conteúdo real do paciente — esse é
// scope do V2 que vai puxar dados ao vivo via mesma fonte que /hoje patient).
//
// MVP demonstra: estrutura grid 12x8 + drag/drop/resize FUNCIONA em tempo real
// e specialist vê o layout do paciente. Conteúdo é tile com nome.

import { useEditMode } from '@/app/(patient)/hoje/_components/edit-mode/edit-mode-provider'
import { CockpitGrid } from '@/app/(patient)/hoje/_components/cockpit/cockpit-grid'
import {
  Activity,
  Droplets,
  Calendar,
  Sparkles,
  TrendingUp,
  Stethoscope,
  Bell,
  Heart,
  Trophy,
  CircleDot,
} from 'lucide-react'
import type { CockpitSlotId } from '@/lib/cockpit/edit-mode'

/** Tiles placeholder pra cada slot — só pra demonstrar layout sem leak de dados PHI do paciente. */
const TILE_META: Record<CockpitSlotId, { label: string; subtitle: string; icon: typeof Activity; color: string }> = {
  specimen: { label: 'Twin Hero', subtitle: 'Specimen 3D + tempo treino', icon: CircleDot, color: 'rgb(212 245 106)' },
  welcome: { label: 'Boas-vindas', subtitle: 'Saudação + data + briefing', icon: Sparkles, color: 'rgb(176 154 255)' },
  streak: { label: 'Sequência', subtitle: 'Streak diário', icon: Activity, color: 'rgb(255 138 76)' },
  hydration_quick: { label: 'Hidratação', subtitle: 'Tracker rápido', icon: Droplets, color: 'rgb(64 200 178)' },
  next_appointment: { label: 'Próxima Consulta', subtitle: 'Agenda', icon: Calendar, color: 'rgb(212 245 106)' },
  apex_briefing: { label: 'Apex Briefing', subtitle: 'IA do dia', icon: Sparkles, color: 'rgb(176 154 255)' },
  adherence_quick: { label: 'Adesão', subtitle: '% do dia', icon: TrendingUp, color: 'rgb(255 138 76)' },
  specialist: { label: 'Especialista', subtitle: 'Card do nutri', icon: Stethoscope, color: 'rgb(64 200 178)' },
  reminders: { label: 'Lembretes', subtitle: 'Tasks ativas', icon: Bell, color: 'rgb(255 107 107)' },
  vitals: { label: 'Vitais', subtitle: 'Wearable data', icon: Heart, color: 'rgb(255 107 107)' },
  quest: { label: 'Quest', subtitle: 'Conquista atual', icon: Trophy, color: 'rgb(255 138 76)' },
}

function PlaceholderTile({ slotId }: { slotId: CockpitSlotId }) {
  const meta = TILE_META[slotId]
  const Icon = meta.icon
  return (
    <div
      className="w-full h-full rounded-xl flex flex-col items-start justify-between p-4 transition-colors"
      style={{
        background: `linear-gradient(135deg, ${meta.color}15, transparent 70%), var(--material-card)`,
        border: `1px solid ${meta.color}30`,
      }}
    >
      <div className="flex items-center gap-2">
        <span
          className="h-9 w-9 rounded-full flex items-center justify-center"
          style={{ background: `${meta.color}20`, color: meta.color }}
        >
          <Icon className="size-4" />
        </span>
        <div>
          <div className="text-sm font-semibold text-white">{meta.label}</div>
          <div className="text-[10px] text-white/55">{meta.subtitle}</div>
        </div>
      </div>
      <div className="text-[10px] font-mono uppercase tracking-wider text-white/40">
        slot: {slotId}
      </div>
    </div>
  )
}

export function CockpitGridSpecialist() {
  const { layout } = useEditMode()
  // Renderiza CockpitGrid existente, mas com slots placeholder ao invés de conteúdo real do paciente
  const slots: Record<CockpitSlotId, React.ReactNode> = {
    specimen: <PlaceholderTile slotId="specimen" />,
    welcome: <PlaceholderTile slotId="welcome" />,
    streak: <PlaceholderTile slotId="streak" />,
    hydration_quick: <PlaceholderTile slotId="hydration_quick" />,
    next_appointment: <PlaceholderTile slotId="next_appointment" />,
    apex_briefing: <PlaceholderTile slotId="apex_briefing" />,
    adherence_quick: <PlaceholderTile slotId="adherence_quick" />,
    specialist: <PlaceholderTile slotId="specialist" />,
    reminders: <PlaceholderTile slotId="reminders" />,
    vitals: <PlaceholderTile slotId="vitals" />,
    quest: <PlaceholderTile slotId="quest" />,
  }

  // Discard `layout` here — CockpitGrid lê do EditModeProvider via useEditMode
  void layout
  return <CockpitGrid slots={slots} />
}
