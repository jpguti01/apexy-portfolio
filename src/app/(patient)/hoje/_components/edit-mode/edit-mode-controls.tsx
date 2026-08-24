'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles, Undo2, Redo2, Layers, Dumbbell, Moon, Apple, Check } from 'lucide-react'
import { useState } from 'react'
import { useEditMode } from './edit-mode-provider'
import { listPresets, type PresetId } from '@/lib/cockpit/edit-mode'
import { AISuggestButton } from './ai-suggest-button'
import { ShareLayoutButton } from './share-layout-button'
import { TemplatesMarketplace } from './templates-marketplace'

const PRESET_ICONS = {
  Sparkles,
  Dumbbell,
  Moon,
  Apple,
} as const

/**
 * Dynamic-Island pill — agora com Undo/Redo + Preset switcher integrados.
 * Mantém o visual fixed top-center sem ocupar espaço no flow.
 */
export function EditModeControls() {
  const {
    isEditMode,
    exitEditMode,
    saveLayout,
    resetLayout,
    isDirty,
    isSaving,
    layout,
    undo,
    redo,
    canUndo,
    canRedo,
    applyPreset,
  } = useEditMode()

  const [presetMenuOpen, setPresetMenuOpen] = useState(false)

  const visibleCount = layout.filter((p) => !p.hidden).length
  const hiddenCount = layout.length - visibleCount

  return (
    <AnimatePresence>
      {isEditMode && (
        <motion.div
          key="edit-mode-pill"
          initial={{ y: -80, opacity: 0, scale: 0.9 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -80, opacity: 0, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          role="toolbar"
          aria-label="Modo Personalização"
          className="
            fixed top-4 left-1/2 -translate-x-1/2 z-[60]
            flex items-center gap-1.5 sm:gap-2
            rounded-full
            bg-black/75
            backdrop-blur-xl backdrop-saturate-150
            border border-white/15
            shadow-2xl shadow-black/40
            px-2 sm:px-3 py-2 sm:py-2.5
            max-w-[calc(100vw-1.5rem)]
          "
        >
          <Sparkles className="size-4 text-brand-primary shrink-0 ml-1" aria-hidden />
          <span className="text-[11px] font-medium text-white/90 hidden md:inline whitespace-nowrap">
            {visibleCount} · {hiddenCount} oc.
          </span>

          {/* ─── Undo / Redo ───────────────────────────────────────────── */}
          <div className="h-4 w-px bg-white/20" aria-hidden />
          <button
            onClick={undo}
            disabled={!canUndo || isSaving}
            aria-label="Desfazer (Ctrl+Z)"
            title="Desfazer (Ctrl+Z)"
            className="h-7 w-7 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <Undo2 className="size-3.5" strokeWidth={2.5} />
          </button>
          <button
            onClick={redo}
            disabled={!canRedo || isSaving}
            aria-label="Refazer (Ctrl+Shift+Z)"
            title="Refazer (Ctrl+Shift+Z)"
            className="h-7 w-7 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <Redo2 className="size-3.5" strokeWidth={2.5} />
          </button>

          {/* ─── AI Suggest ────────────────────────────────────────────── */}
          <div className="h-4 w-px bg-white/20" aria-hidden />
          <AISuggestButton />

          {/* ─── Preset switcher ───────────────────────────────────────── */}
          <div className="h-4 w-px bg-white/20" aria-hidden />
          <div className="relative">
            <button
              onClick={() => setPresetMenuOpen((o) => !o)}
              disabled={isSaving}
              aria-label="Aplicar preset de layout"
              aria-expanded={presetMenuOpen}
              className={[
                'h-7 px-2.5 rounded-full',
                'flex items-center gap-1.5',
                'text-[11px] font-medium',
                presetMenuOpen
                  ? 'bg-brand-primary/20 text-brand-primary'
                  : 'text-white/70 hover:text-white hover:bg-white/10',
                'transition disabled:opacity-30',
              ].join(' ')}
            >
              <Layers className="size-3.5" strokeWidth={2.5} />
              <span className="hidden sm:inline">Presets</span>
            </button>

            <AnimatePresence>
              {presetMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="
                    absolute top-full mt-3 left-1/2 -translate-x-1/2
                    w-72 rounded-2xl
                    bg-black/90 backdrop-blur-xl
                    border border-white/15
                    shadow-2xl shadow-black/50
                    p-2 z-50
                  "
                  role="menu"
                >
                  <div className="text-[10px] font-mono uppercase tracking-wider text-white/40 px-3 pt-1 pb-2">
                    Escolha um preset
                  </div>
                  {listPresets().map((preset) => {
                    const Icon = PRESET_ICONS[preset.icon] ?? Sparkles
                    return (
                      <button
                        key={preset.id}
                        onClick={() => {
                          applyPreset(preset.id as PresetId)
                          setPresetMenuOpen(false)
                        }}
                        role="menuitem"
                        className="
                          w-full flex items-start gap-3
                          px-3 py-2.5 rounded-xl
                          text-left
                          hover:bg-white/8 transition
                        "
                      >
                        <span
                          className="
                            flex h-9 w-9 items-center justify-center rounded-full flex-shrink-0
                            bg-brand-primary/15 text-brand-primary
                          "
                        >
                          <Icon className="size-4" strokeWidth={2.2} />
                        </span>
                        <span className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-white">
                            {preset.name}
                          </div>
                          <div className="text-[11px] text-white/55 leading-snug">
                            {preset.description}
                          </div>
                        </span>
                      </button>
                    )
                  })}
                  <div className="mt-1 mx-2 pt-2 border-t border-white/10">
                    <div className="text-[10px] text-white/40 px-1">
                      Aplicar preset não salva automaticamente — confirme com Concluído.
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ─── Sharing marketplace ────────────────────────────────────── */}
          <div className="h-4 w-px bg-white/20 hidden md:block" aria-hidden />
          <div className="hidden md:flex items-center gap-1">
            <ShareLayoutButton />
            <TemplatesMarketplace />
          </div>

          <div className="h-4 w-px bg-white/20" aria-hidden />

          <button
            onClick={resetLayout}
            disabled={isSaving}
            className="text-[11px] text-white/70 hover:text-white px-2 py-1 rounded-full hover:bg-white/10 transition disabled:opacity-50 hidden sm:inline-block"
          >
            Restaurar
          </button>

          <button
            onClick={exitEditMode}
            disabled={isSaving}
            className="text-[11px] text-white/70 hover:text-white px-2 py-1 rounded-full hover:bg-white/10 transition disabled:opacity-50 hidden md:inline-block"
          >
            Cancelar
          </button>

          <motion.button
            onClick={saveLayout}
            disabled={isSaving || !isDirty}
            whileTap={{ scale: 0.94 }}
            className="text-[11px] font-semibold text-black bg-brand-primary hover:opacity-90 px-3 py-1.5 rounded-full transition disabled:opacity-40 flex items-center gap-1"
          >
            {isSaving ? (
              'Salvando…'
            ) : (
              <>
                <Check className="size-3" strokeWidth={3} />
                Concluído
              </>
            )}
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
