'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Image from 'next/image'
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { useTranslations } from 'next-intl'

// ── Phone frame ──────────────────────────────────────────────────────────────
//
// Dois modos de renderizacao:
//  (A) Moldura CSS titanium (default) — desenhada via CSS, sem assets.
//  (B) Moldura PNG fotorrealista — gere no Google AI Studio uma PNG de iPhone
//      com a TELA TRANSPARENTE, salve em public/onboarding/iphone-frame.png,
//      e flip PHONE_FRAME.enabled = true. Calibre `screen` pros insets da PNG.
const PHONE_FRAME = {
  enabled: true,
  src: '/onboarding/iphone-frame.png',
  // PNG recortada pra 438x871 (aspect 0.5029). Insets do furo da tela medidos
  // do alpha (crop-frame.cjs). Ajustar so se trocar a PNG.
  aspect: '438 / 871',  // largura/altura da PNG recortada
  screen: { top: 2.99, left: 6.85, right: 6.62, bottom: 9.53, radius: 7 },
}

function PhoneMockup({
  src,
  alt,
  glowColor,
  reflection = true,
}: {
  src: string
  alt: string
  glowColor: string
  reflection?: boolean
}) {
  // Altura adaptativa via custom property:
  //   - viewport curto (<720px): 34vh
  //   - viewport alto (>=720px): 44vh, capped em 360px
  // Proporcao 9/19.5 = iPhone real. Raio de canto ~16% da largura (iPhone real),
  // NAO 27% (que dava aquele look "celular de brinquedo" arredondado demais).

  // Conteudo da tela (screenshot) — reutilizado nos dois modos.
  const screenImg = (
    <Image
      src={src}
      alt={alt}
      width={390}
      height={844}
      priority
      className="absolute inset-0 w-full h-full object-cover object-top"
    />
  )

  return (
    <div
      className="relative [--mockup-h:32vh] [@media(min-height:720px)]:[--mockup-h:40vh]"
      style={{
        height: 'min(330px, var(--mockup-h))',
        aspectRatio: PHONE_FRAME.enabled ? PHONE_FRAME.aspect : '9 / 19.5',
      }}
    >
      {PHONE_FRAME.enabled ? (
        /* ── Modo B: moldura PNG fotorrealista (Google AI Studio) ────────── */
        <>
          <div
            className="absolute overflow-hidden"
            style={{
              top: `${PHONE_FRAME.screen.top}%`,
              left: `${PHONE_FRAME.screen.left}%`,
              right: `${PHONE_FRAME.screen.right}%`,
              bottom: `${PHONE_FRAME.screen.bottom}%`,
              borderRadius: `${PHONE_FRAME.screen.radius}%`,
              background: '#070B14',
            }}
          >
            {screenImg}
          </div>
          <Image
            src={PHONE_FRAME.src}
            alt=""
            fill
            priority
            sizes="260px"
            className="object-contain pointer-events-none select-none z-10"
          />
        </>
      ) : (
        /* ── Modo A: moldura CSS titanium ────────────────────────────────── */
        <>
          {/* Botoes laterais (titanium) — vendem o look "iPhone de verdade".
              Esquerda: action/mute + volume up + volume down. Direita: power. */}
          <span aria-hidden className="absolute left-[-2px] top-[20%] w-[2.5px] h-[5%] rounded-full" style={{ background: 'linear-gradient(180deg,#8a8d93,#3a3c40)' }} />
          <span aria-hidden className="absolute left-[-2px] top-[30%] w-[2.5px] h-[9%] rounded-full" style={{ background: 'linear-gradient(180deg,#8a8d93,#3a3c40)' }} />
          <span aria-hidden className="absolute left-[-2px] top-[41%] w-[2.5px] h-[9%] rounded-full" style={{ background: 'linear-gradient(180deg,#8a8d93,#3a3c40)' }} />
          <span aria-hidden className="absolute right-[-2px] top-[34%] w-[2.5px] h-[12%] rounded-full" style={{ background: 'linear-gradient(180deg,#8a8d93,#3a3c40)' }} />

          {/* Chassis externo — moldura titanium (espessa + gradiente metalico) */}
          <div
            className="absolute inset-0 rounded-[30px] p-[3px]"
            style={{
              background:
                'linear-gradient(145deg, #c8cace 0%, #6e7176 14%, #2c2e31 38%, #1b1c1e 60%, #46484c 82%, #b9bbbf 100%)',
              boxShadow:
                '0 22px 50px -18px rgba(0,0,0,0.65), 0 4px 14px rgba(0,0,0,0.4), inset 0 0 0 0.5px rgba(255,255,255,0.18)',
            }}
          >
            {/* Borda preta fina entre titanium e tela (gap real do iPhone) */}
            <div className="relative w-full h-full rounded-[27px] p-[2px]" style={{ background: '#050608' }}>
              {/* Screen — edge-to-edge */}
              <div
                className="relative w-full h-full rounded-[25px] overflow-hidden"
                style={{ background: '#070B14' }}
              >
                {screenImg}
                {/* Dynamic Island — pill flutuando sobre o conteudo */}
                <div
                  className="absolute top-[9px] left-1/2 -translate-x-1/2 z-10"
                  style={{ width: '30%', height: '13px', background: '#000', borderRadius: '999px', boxShadow: '0 0 0 0.5px rgba(255,255,255,0.05)' }}
                />
                {/* Vignette sutil pra dar profundidade na tela */}
                <div
                  className="absolute inset-0 pointer-events-none rounded-[25px]"
                  style={{ boxShadow: 'inset 0 0 18px rgba(0,0,0,0.45)' }}
                />
              </div>
            </div>
          </div>
          {/* Sheen — reflexo diagonal sutil sobre o vidro */}
          <div
            className="absolute inset-0 rounded-[30px] pointer-events-none"
            style={{ background: 'linear-gradient(135deg,rgba(255,255,255,0.09) 0%,transparent 42%)' }}
          />
        </>
      )}

      {/* Glow inferior — sugere elevacao do phone (ambos os modos) */}
      <div
        className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-20 h-3 blur-lg opacity-25 pointer-events-none"
        style={{ background: glowColor }}
      />

      {/* Reflexo no "chao" — copia espelhada + fade. Mode B espelha a moldura
          PNG inteira (object-contain); mode A espelha o screenshot. Desligado
          sob prefers-reduced-motion. */}
      {reflection && (
        <div
          aria-hidden
          className="absolute left-0 right-0 overflow-hidden pointer-events-none"
          style={{
            top: '100%',
            height: '26%',
            opacity: PHONE_FRAME.enabled ? 0.3 : 0.42,
            WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, transparent 62%)',
            maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, transparent 62%)',
          }}
        >
          {PHONE_FRAME.enabled ? (
            <Image
              src={PHONE_FRAME.src}
              alt=""
              width={438}
              height={871}
              className="w-full h-full object-contain object-top"
              style={{ transform: 'scaleY(-1)' }}
            />
          ) : (
            <Image
              src={src}
              alt=""
              width={390}
              height={844}
              className="w-full h-full object-cover object-bottom mx-auto"
              style={{ transform: 'scaleY(-1)' }}
            />
          )}
        </div>
      )}
    </div>
  )
}

// ── Slide definitions ─────────────────────────────────────────────────────────

type SlideKey = 'slide1' | 'slide2' | 'slide3'

const slides: Array<{
  id: number
  bg: string[]
  bgImage: string
  glowColor: string
  accentColor: string
  i18nKey: SlideKey
  image: string
}> = [
  {
    id: 0,
    bg: [
      'radial-gradient(ellipse 70% 50% at 85% 15%, rgba(200,80,0,0.22) 0%, transparent 100%)',
      'radial-gradient(ellipse 50% 60% at 15% 85%, rgba(212,245,106,0.07) 0%, transparent 100%)',
    ],
    bgImage: '/onboarding/bg/treino.jpg',
    glowColor: '#f97316',
    accentColor: '#f97316',
    i18nKey: 'slide1',
    image: '/onboarding/treino.png',
  },
  {
    id: 1,
    bg: [
      'radial-gradient(ellipse 70% 50% at 85% 15%, rgba(0,110,210,0.22) 0%, transparent 100%)',
      'radial-gradient(ellipse 50% 60% at 15% 85%, rgba(212,245,106,0.09) 0%, transparent 100%)',
    ],
    bgImage: '/onboarding/bg/cardio.jpg',
    glowColor: '#9cc84a',
    accentColor: '#9cc84a',
    i18nKey: 'slide2',
    image: '/onboarding/progresso.png',
  },
  {
    id: 2,
    bg: [
      'radial-gradient(ellipse 70% 50% at 85% 15%, rgba(163,230,53,0.20) 0%, transparent 100%)',
      'radial-gradient(ellipse 50% 60% at 15% 85%, rgba(212,245,106,0.10) 0%, transparent 100%)',
    ],
    bgImage: '/onboarding/bg/nutricao.jpg',
    glowColor: '#a3e635',
    accentColor: '#a3e635',
    i18nKey: 'slide3',
    image: '/onboarding/nutricao.png',
  },
]

// ── Main component ────────────────────────────────────────────────────────────

interface OnboardingCarouselProps {
  onLogin: () => void
  onSignup: () => void
}

export function OnboardingCarousel({ onLogin, onSignup }: OnboardingCarouselProps) {
  const t = useTranslations('auth')
  const [current, setCurrent] = useState(0)
  const touchStartX = useRef(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const startAutoplay = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length)
    }, 4500)
  }, [])

  const goTo = useCallback(
    (index: number) => {
      setCurrent(index)
      startAutoplay()
    },
    [startAutoplay],
  )

  useEffect(() => {
    startAutoplay()
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [startAutoplay])

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    const dx = e.changedTouches[0].clientX - touchStartX.current
    if (Math.abs(dx) > 48) {
      goTo(
        dx < 0
          ? (current + 1) % slides.length
          : (current - 1 + slides.length) % slides.length,
      )
    }
  }

  const slide = slides[current]

  // ── Acessibilidade: prefers-reduced-motion desliga parallax + reflexo ───────
  const [reduceMotion, setReduceMotion] = useState(false)
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduceMotion(m.matches)
    update()
    m.addEventListener('change', update)
    return () => m.removeEventListener('change', update)
  }, [])

  // ── Pre-carrega os screenshots dos 3 slides (evita flicker na troca) ────────
  useEffect(() => {
    slides.forEach((s) => {
      const img = new window.Image()
      img.src = s.image
    })
  }, [])

  // ── Parallax sutil do celular (pointer-driven, sem re-render) ───────────────
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const springCfg = { stiffness: 140, damping: 18, mass: 0.4 }
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), springCfg)
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), springCfg)
  const translateX = useSpring(useTransform(mx, [-0.5, 0.5], [-12, 12]), springCfg)
  const translateY = useSpring(useTransform(my, [-0.5, 0.5], [-8, 8]), springCfg)

  const handlePointerMove = (e: React.PointerEvent) => {
    mx.set(e.clientX / window.innerWidth - 0.5)
    my.set(e.clientY / window.innerHeight - 0.5)
  }
  const handlePointerLeave = () => {
    mx.set(0)
    my.set(0)
  }

  // ── Tilt por giroscopio no mobile (Android funciona direto; iOS exige
  //    permissao via gesto → pulamos pra nao disparar popup no load). ──────────
  useEffect(() => {
    if (reduceMotion) return
    const DOE = (typeof window !== 'undefined' ? window.DeviceOrientationEvent : undefined) as
      | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> })
      | undefined
    if (!DOE || typeof DOE.requestPermission === 'function') return // iOS: no fallback silencioso
    const handler = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return
      const clamp = (v: number) => Math.max(-0.5, Math.min(0.5, v))
      mx.set(clamp(e.gamma / 45)) // esquerda/direita [-90,90]
      my.set(clamp((e.beta - 45) / 45)) // frente/tras, ~45° = neutro
    }
    window.addEventListener('deviceorientation', handler)
    return () => window.removeEventListener('deviceorientation', handler)
  }, [reduceMotion, mx, my])

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden select-none"
      style={{ backgroundColor: '#070B14' }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onPointerMove={reduceMotion ? undefined : handlePointerMove}
      onPointerLeave={reduceMotion ? undefined : handlePointerLeave}
    >
      {/* Layered background */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current}
          className="absolute inset-0 pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7 }}
        >
          {/* Foto contextual (musculacao / cardio / refeicao) */}
          <Image
            src={slide.bgImage}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-40"
          />
          {/* Overlay vertical escuro para legibilidade do mockup e CTA.
              Topo levemente menos denso para a foto respirar atras do
              celular; base bem escura para os CTAs ficarem nitidos. */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(7,11,20,0.45) 0%, rgba(7,11,20,0.72) 45%, rgba(7,11,20,0.94) 100%)',
            }}
          />
          {/* Acentos de cor por slide */}
          {slide.bg.map((layer, i) => (
            <div key={i} className="absolute inset-0" style={{ background: layer }} />
          ))}
        </motion.div>
      </AnimatePresence>

      {/* Coluna central — em desktop o conteudo nao estica full-width; vira uma
          coluna tipo "preview de app". O background continua full-bleed atras. */}
      <div className="relative z-10 flex flex-col flex-1 min-h-0 w-full max-w-[480px] mx-auto">

      {/* Brand header — Apexy logo + wordmark.
          pt usa safe-area-inset-top pra nunca colidir com a chrome do browser
          (toolbar Vercel/notch). gap-0 + -ml grudam icone e nome. */}
      <div
        className="relative z-20 flex items-center justify-center gap-0 pb-2 flex-shrink-0"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 28px)' }}
      >
        <Image
          src="/brand/apexy-icon-t.png"
          alt=""
          width={52}
          height={52}
          priority
          className="opacity-100 w-[44px] h-[44px] [@media(min-height:720px)]:w-[52px] [@media(min-height:720px)]:h-[52px]"
        />
        <Image
          src="/brand/apexy-wordmark-t.png"
          alt="Apexy"
          width={104}
          height={19}
          priority
          className="opacity-100 -ml-1"
          style={{ height: 'auto' }}
        />
      </div>

      {/* Phone mockup — hero area.
          Padding reduzido em viewports curtos para o mockup nao ser clipado. */}
      <div className="relative z-10 flex-1 flex items-center justify-center pt-2 pb-6 [@media(min-height:720px)]:pt-4 [@media(min-height:720px)]:pb-12 min-h-0">
        <motion.div
          className="flex-shrink-0"
          style={reduceMotion ? undefined : { rotateX, rotateY, x: translateX, y: translateY, transformPerspective: 1000 }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={current}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.93 }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.97 }}
              transition={{ duration: reduceMotion ? 0.25 : 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <PhoneMockup
                src={slide.image}
                alt={t(`carousel.${slide.i18nKey}.alt`)}
                glowColor={slide.glowColor}
                reflection={!reduceMotion}
              />
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Text content — min-h so em viewports altos para evitar empurrar
          o mockup pra fora em telas curtas. */}
      <div className="relative z-10 px-8 pt-2 pb-3 [@media(min-height:720px)]:pt-4 [@media(min-height:720px)]:pb-4 text-center [@media(min-height:720px)]:min-h-[128px] flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            className="flex flex-col items-center"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.06 }}
          >
            {/* Eyebrow pill — wrapper com halo de neon atras do texto.
                O glow fica centralizado no pill (nao orfao entre mockup e pill). */}
            <div className="relative inline-flex items-center justify-center mb-4">
              {/* Halo colorido atras do pill — efeito neon */}
              <div
                aria-hidden
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                style={{
                  width: '160%',
                  height: '320%',
                  background: `radial-gradient(ellipse at center, ${slide.glowColor}80 0%, ${slide.glowColor}40 30%, transparent 70%)`,
                  filter: 'blur(14px)',
                }}
              />
              <span
                className="relative inline-flex items-center px-3 py-1 rounded-full font-syne font-semibold uppercase"
                style={{
                  fontSize: '10px',
                  letterSpacing: '0.18em',
                  lineHeight: 1,
                  color: slide.accentColor,
                  background: `linear-gradient(180deg, rgba(7,11,20,0.6) 0%, rgba(7,11,20,0.78) 100%), ${slide.accentColor}10`,
                  border: `1px solid ${slide.accentColor}55`,
                  boxShadow: `inset 0 0 0 0.5px rgba(255,255,255,0.06)`,
                }}
              >
                {t(`carousel.${slide.i18nKey}.tag`)}
              </span>
            </div>

            {/* Headline */}
            <h2
              className="font-syne text-white mb-3 whitespace-pre-line"
              style={{
                fontSize: 'clamp(1.4rem, 5.6vw, 1.7rem)',
                fontWeight: 700,
                letterSpacing: '0',
                lineHeight: 1.1,
              }}
            >
              {t(`carousel.${slide.i18nKey}.headline`)}
            </h2>

            {/* Subline */}
            <p
              className="leading-relaxed max-w-[280px]"
              style={{
                fontSize: '13.5px',
                letterSpacing: '0',
                color: 'rgba(255,255,255,0.5)',
              }}
            >
              {t(`carousel.${slide.i18nKey}.subline`)}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Dots */}
      <div className="relative z-10 flex items-center justify-center gap-1.5 py-2 [@media(min-height:720px)]:py-3">
        {slides.map((s, i) => (
          <button
            key={i}
            onClick={() => goTo(i)}
            aria-label={`Slide ${i + 1}`}
            style={{
              height: '5px',
              width: i === current ? '20px' : '5px',
              borderRadius: '99px',
              background: i === current ? slide.accentColor : 'rgba(255,255,255,0.18)',
              transition:
                'width 380ms cubic-bezier(0.16,1,0.3,1), background 300ms ease',
            }}
          />
        ))}
      </div>

      {/* CTAs */}
      <div className="relative z-10 w-full max-w-sm mx-auto px-6 space-y-2.5 pb-5 pt-2 [@media(min-height:720px)]:pb-10 [@media(min-height:720px)]:pt-3">
        <button
          onClick={onSignup}
          className="w-full py-4 rounded-xl text-white font-syne font-semibold text-sm active:scale-[0.97] transition-all duration-200"
          style={{
            background: `linear-gradient(135deg, ${slide.accentColor} 0%, ${
              slide.id === 0 ? '#f55a5a' : slide.id === 1 ? '#d4f56a' : '#65a30d'
            } 100%)`,
            boxShadow: `0 8px 28px ${slide.glowColor}40`,
            letterSpacing: '0',
          }}
        >
          {t('carousel.create_account_cta')}
        </button>
        <button
          onClick={onLogin}
          className="w-full py-2 text-sm font-medium transition-colors"
          style={{ color: 'rgba(255,255,255,0.38)', letterSpacing: '0' }}
          onMouseEnter={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.65)')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.38)')}
        >
          {t('carousel.have_account_cta')}
        </button>
      </div>
      </div>
    </div>
  )
}
