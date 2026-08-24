'use client'

import { useCallback } from 'react'
import { Trophy } from 'lucide-react'
import { ApexyIconBadge } from '@/components/brand/apexy-icon-badge'
import type { Achievement } from '@/types/achievements'

interface ShareCardProps {
  achievement: Achievement
  level: number
  referralCode: string
  onClose: () => void
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawCard(
  canvas: HTMLCanvasElement,
  achievement: Achievement,
  level: number,
  referralCode: string
) {
  const ctx = canvas.getContext('2d')!
  canvas.width = 1080
  canvas.height = 1920

  ctx.fillStyle = '#0a0a0a'
  ctx.fillRect(0, 0, 1080, 1920)

  const difficultyColor =
    achievement.difficulty === 'ultra'   ? '#a78bfa'
    : achievement.difficulty === 'dificil' ? '#fb923c'
    : achievement.difficulty === 'medio'   ? '#fbbf24'
    : achievement.difficulty === 'normal'  ? '#38bdf8'
    : '#a8a29e' // facil
  const tierColor = difficultyColor

  ctx.fillStyle = tierColor
  ctx.globalAlpha = 0.08
  ctx.beginPath()
  ctx.arc(540, 700, 300, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1

  ctx.fillStyle = '#d4f56a'
  ctx.font = 'bold 48px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('APEX', 540, 200)

  ctx.strokeStyle = tierColor
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(540, 700, 120, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = tierColor
  ctx.font = 'bold 38px sans-serif'
  ctx.fillText('APEX', 540, 715)

  ctx.fillStyle = tierColor
  ctx.font = 'bold 16px sans-serif'
  ctx.fillText('CONQUISTA DESBLOQUEADA', 540, 900)

  ctx.fillStyle = '#f0ece3'
  ctx.font = 'bold 52px sans-serif'
  ctx.fillText(achievement.title, 540, 1020)

  ctx.fillStyle = '#888580'
  ctx.font = '28px sans-serif'
  ctx.fillText(achievement.description, 540, 1080)

  ctx.fillStyle = tierColor
  ctx.font = 'bold 40px sans-serif'
  ctx.fillText(`+${achievement.xp_reward} XP`, 540, 1180)

  ctx.fillStyle = '#888580'
  ctx.font = '24px sans-serif'
  ctx.fillText(`Level ${level}`, 540, 1240)

  ctx.fillStyle = '#1a1a1a'
  roundedRect(ctx, 340, 1400, 400, 100, 20)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.13)'
  ctx.lineWidth = 1
  roundedRect(ctx, 340, 1400, 400, 100, 20)
  ctx.stroke()

  ctx.fillStyle = '#888580'
  ctx.font = '20px sans-serif'
  ctx.fillText('Codigo de convite', 540, 1435)

  ctx.fillStyle = '#d4f56a'
  ctx.font = 'bold 36px monospace'
  ctx.fillText(referralCode, 540, 1480)

  ctx.fillStyle = '#888580'
  ctx.font = '22px sans-serif'
  ctx.fillText('Baixe o Apex e comece sua jornada', 540, 1620)
}

export function ShareCardGenerator({ achievement, level, referralCode, onClose }: ShareCardProps) {
  const handleDownload = useCallback(() => {
    const canvas = document.createElement('canvas')
    drawCard(canvas, achievement, level, referralCode)

    canvas.toBlob(blob => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `apex-${achievement.slug}.png`
      a.click()
      URL.revokeObjectURL(url)
    }, 'image/png')
  }, [achievement, level, referralCode])

  const handleWhatsApp = useCallback(() => {
    const text = encodeURIComponent(
      `Desbloqueei a conquista "${achievement.title}" no Apex!\n\nUse meu codigo ${referralCode} para comecar.\n\n`
    )

    if (navigator.share) {
      navigator.share({
        title: `Apex — ${achievement.title}`,
        text: `Desbloqueei a conquista "${achievement.title}" no Apex! Use meu codigo ${referralCode}`,
      }).catch(() => {})
    } else {
      window.open(`https://wa.me/?text=${text}`, '_blank')
    }
  }, [achievement, referralCode])

  return (
    <div className="fixed inset-0 z-[95] bg-black/70 backdrop-blur-sm flex items-center justify-center p-6" onClick={onClose}>
      <div
        className="bg-app-bg2 border border-border-strong rounded-cardLg p-6 max-w-sm w-full"
        onClick={e => e.stopPropagation()}
      >
        <h3 className="font-syne text-lg font-bold text-text-primary mb-4 text-center">
          Compartilhar Conquista
        </h3>

        <div className="bg-app-bg rounded-card p-5 mb-5 text-center border border-border-subtle">
          <ApexyIconBadge icon={Trophy} tone="gold" size="lg" active className="mx-auto mb-3" />
          <p className="font-syne font-bold text-text-primary">{achievement.title}</p>
          <p className="text-xs text-text-muted mt-1">{achievement.description}</p>
          <p className="font-syne text-sm font-bold text-brand-orange mt-2">+{achievement.xp_reward} XP</p>
          <p className="text-xs text-text-muted mt-3">Codigo: <span className="font-mono text-brand-primary font-bold">{referralCode}</span></p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleDownload}
            className="flex-1 bg-app-bg3 border border-border-strong text-text-primary font-syne text-xs font-bold py-3 rounded-card hover:border-white/20 transition-colors"
          >
            Salvar Imagem
          </button>
          <button
            onClick={handleWhatsApp}
            className="flex-1 bg-brand-primary text-on-primary font-syne text-xs font-bold py-3 rounded-card hover:opacity-90 transition-opacity"
          >
            Enviar WhatsApp
          </button>
        </div>

        <button
          onClick={onClose}
          className="w-full mt-3 text-text-muted font-syne text-xs font-semibold py-2 hover:text-text-primary transition-colors"
        >
          Fechar
        </button>
      </div>
    </div>
  )
}
