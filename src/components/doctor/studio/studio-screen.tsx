'use client'

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useRouter } from 'next/navigation'
import {
  Camera,
  Captions,
  CheckCircle2,
  ChevronRight,
  Clapperboard,
  Copy,
  ExternalLink,
  Film,
  Gauge,
  Hash,
  Instagram,
  Layers3,
  Lightbulb,
  Music2,
  PauseCircle,
  Play,
  RefreshCw,
  Radio,
  Scissors,
  WandSparkles,
  Youtube,
  type LucideIcon,
} from 'lucide-react'
import { Btn2, Card2, Pill2, SectionTitle2 } from '@/components/ui-2.0'
import {
  STUDIO_TEMPLATES,
  buildStudioPublicationHref,
  computeStudioReadiness,
  generateStudioPackage,
  getStudioTemplate,
  type StudioPlatform,
  type StudioRecordingMode,
  type StudioTemplate,
} from '@/lib/studio/production-engine'

const PLATFORM_META: Record<StudioPlatform, { icon: LucideIcon; label: string; status: string }> = {
  instagram: { icon: Instagram, label: 'Reels', status: 'legenda + capa prontas' },
  tiktok: { icon: Music2, label: 'TikTok', status: 'export pronto; conexao oficial pendente' },
  youtube: { icon: Youtube, label: 'Shorts', status: 'titulo + tags prontos' },
}

const RECENT_CLIPS = [
  { title: '"Carbo a noite engorda?"', views: '2.4k', platform: 'instagram' as const, trend: '+18%' },
  { title: '"3 erros no leg day"', views: '8.1k', platform: 'tiktok' as const, trend: '+41%' },
  { title: '"Whey vale a pena?"', views: '12k', platform: 'youtube' as const, trend: 'quente' },
  { title: '"Jejum intermitente"', views: '3.2k', platform: 'instagram' as const, trend: '+9%' },
]

const TREND_SUGGESTIONS = [
  'Cafe da manha para hipertrofia sem ovos',
  'Dieta da maca: onde mora o risco?',
  'Creatina para mulheres: mito ou fato',
  'Suco natural vs suco de caixinha',
]

export function StudioScreen() {
  const router = useRouter()
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [selectedTemplate, setSelectedTemplate] = useState<StudioTemplate['id']>('technique')
  const [mode, setMode] = useState<StudioRecordingMode>('guided')
  const [stage, setStage] = useState<'brief' | 'recording' | 'post'>('brief')
  const [isRecording, setIsRecording] = useState(false)
  const [teleprompterPaused, setTeleprompterPaused] = useState(false)
  const [durationSeconds, setDurationSeconds] = useState(30)
  const [selectedHook, setSelectedHook] = useState(0)
  const [copied, setCopied] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [micReady, setMicReady] = useState(false)
  const [permissionError, setPermissionError] = useState<string | null>(null)
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null)

  const activeTemplate = getStudioTemplate(selectedTemplate)
  const studioPackage = useMemo(
    () => generateStudioPackage(activeTemplate, mode, durationSeconds || activeTemplate.durationSeconds),
    [activeTemplate, mode, durationSeconds],
  )
  const readiness = computeStudioReadiness({
    hasCamera: cameraReady,
    hasMic: micReady,
    brightness: isRecording ? 82 : 76,
    audioLevel: teleprompterPaused ? 18 : 31,
    hasFrame: cameraReady,
  })
  const publicationHref = buildStudioPublicationHref(activeTemplate, studioPackage)

  useEffect(() => {
    const videoNode = videoRef.current
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      if (videoNode?.srcObject) videoNode.srcObject = null
    }
  }, [])

  const ensureMedia = async () => {
    if (streamRef.current) return streamRef.current
    if (!navigator.mediaDevices?.getUserMedia) {
      setPermissionError('Este navegador nao liberou camera/microfone para gravacao direta.')
      return null
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1080 }, height: { ideal: 1920 } },
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
      streamRef.current = stream
      setCameraReady(stream.getVideoTracks().length > 0)
      setMicReady(stream.getAudioTracks().length > 0)
      setPermissionError(null)
      if (videoRef.current) videoRef.current.srcObject = stream
      return stream
    } catch {
      setCameraReady(false)
      setMicReady(false)
      setPermissionError('Permita camera e microfone para gravar direto no Apex Studio.')
      return null
    }
  }

  const startRecording = async () => {
    const stream = await ensureMedia()
    if (!stream) return
    if (typeof MediaRecorder === 'undefined') {
      setPermissionError('Este navegador nao suporta gravacao direta. Use upload manual na area de postagem.')
      return
    }
    chunksRef.current = []
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : 'video/webm'
    const recorder = new MediaRecorder(stream, { mimeType })
    recorderRef.current = recorder
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data)
    }
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mimeType })
      setRecordedBlob(blob)
    }
    recorder.start()
    setStage('recording')
    setIsRecording(true)
    setTeleprompterPaused(false)
    setDurationSeconds(activeTemplate.durationSeconds)
  }

  const finishRecording = () => {
    recorderRef.current?.stop()
    setStage('post')
    setIsRecording(false)
    setTeleprompterPaused(false)
  }

  const openPublication = () => {
    if (recordedBlob) {
      window.__apexStudioRecording = {
        blob: recordedBlob,
        filename: `apex-studio-${activeTemplate.id}-${Date.now()}.webm`,
      }
    }
    router.push(publicationHref)
  }

  const copyPackage = async () => {
    const text = [
      studioPackage.title,
      '',
      studioPackage.caption,
      '',
      studioPackage.hashtags.map((tag) => `#${tag}`).join(' '),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div data-design="2.0" className="mx-auto flex max-w-screen-2xl flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-syne inline-flex flex-wrap items-center gap-3 text-[28px] font-extrabold leading-[1.05] text-text-primary md:text-[40px]">
            Apex Studio
            <Pill2 tone="accent" soft size="xs">BETA · CREATOR IA</Pill2>
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-text-muted md:text-base">
            Grave com teleprompter, perguntas guiadas e pos-producao automatica. O resultado ja sai pronto para publicar no Marketplace e exportar para Reels, TikTok e Shorts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Btn2 tone="secondary" icon={<ExternalLink size={15} />} onClick={() => router.push('/preferencias/plataforma/integracoes')}>
            Conectar canais
          </Btn2>
          <Btn2 icon={<WandSparkles size={16} />} onClick={startRecording}>
            Gravar com IA
          </Btn2>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-4">
          <RecorderStage
            activeTemplate={activeTemplate}
            mode={mode}
            stage={stage}
            isRecording={isRecording}
            teleprompterPaused={teleprompterPaused}
            selectedHook={selectedHook}
            readiness={readiness}
            videoRef={videoRef}
            permissionError={permissionError}
            hasRecordedVideo={Boolean(recordedBlob)}
            onPrepare={ensureMedia}
            onModeChange={setMode}
            onStart={startRecording}
            onFinish={finishRecording}
            onPause={() => setTeleprompterPaused((value) => !value)}
          />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_0.9fr]">
            <PostProductionPanel activeTemplate={activeTemplate} viralScore={studioPackage.viralScore} />
            <DistributionPanel
              studioPackage={studioPackage}
              publicationHref={publicationHref}
              copied={copied}
              onCopy={copyPackage}
              hasRecordedVideo={Boolean(recordedBlob)}
              onPublish={openPublication}
            />
          </div>
        </div>

        <aside className="flex flex-col gap-4">
          <TemplatePanel
            selectedTemplate={selectedTemplate}
            onSelect={(id) => {
              setSelectedTemplate(id)
              setStage('brief')
              setIsRecording(false)
              setDurationSeconds(getStudioTemplate(id).durationSeconds)
              setSelectedHook(0)
            }}
          />

          <HookPanel
            activeTemplate={activeTemplate}
            selectedHook={selectedHook}
            onSelect={setSelectedHook}
          />

          <TrendsPanel />
          <RecentClipsPanel />
        </aside>
      </div>
    </div>
  )
}

function RecorderStage({
  activeTemplate,
  mode,
  stage,
  isRecording,
  teleprompterPaused,
  selectedHook,
  readiness,
  videoRef,
  permissionError,
  hasRecordedVideo,
  onPrepare,
  onModeChange,
  onStart,
  onFinish,
  onPause,
}: {
  activeTemplate: StudioTemplate
  mode: StudioRecordingMode
  stage: 'brief' | 'recording' | 'post'
  isRecording: boolean
  teleprompterPaused: boolean
  selectedHook: number
  readiness: ReturnType<typeof computeStudioReadiness>
  videoRef: RefObject<HTMLVideoElement | null>
  permissionError: string | null
  hasRecordedVideo: boolean
  onPrepare: () => Promise<MediaStream | null>
  onModeChange: (mode: StudioRecordingMode) => void
  onStart: () => void
  onFinish: () => void
  onPause: () => void
}) {
  const question = activeTemplate.questions[stage === 'post' ? activeTemplate.questions.length - 1 : 0]
  const line = activeTemplate.script[stage === 'recording' ? 1 : 0]

  return (
    <Card2 padded={false} className="relative min-h-[560px] overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 20%, rgb(var(--color-primary-rgb) / 0.12), transparent 34%), linear-gradient(135deg, var(--color-bg2) 0%, var(--color-bg) 100%)',
        }}
      />
      <div className="absolute inset-x-0 top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-bg)]/86 px-4 py-3 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          <ModeButton active={mode === 'guided'} icon={Lightbulb} label="Perguntas guiadas" onClick={() => onModeChange('guided')} />
          <ModeButton active={mode === 'teleprompter'} icon={Captions} label="Teleprompter IA" onClick={() => onModeChange('teleprompter')} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {readiness.map((signal) => (
            <Pill2
              key={signal.id}
              tone={signal.status === 'warn' ? 'warning' : signal.status === 'ok' ? 'success' : 'neutral'}
              soft={signal.status !== 'ok'}
              size="xs"
            >
              {signal.label}: {signal.detail}
            </Pill2>
          ))}
        </div>
      </div>

      <div className="relative z-0 grid min-h-[560px] place-items-center px-4 pb-28 pt-24 md:pb-24">
        <div className="relative flex aspect-[9/16] h-[430px] max-h-[70vh] w-full max-w-[250px] flex-col justify-between overflow-hidden rounded-[34px] border border-[var(--color-border-mid)] bg-black shadow-[0_40px_120px_rgba(0,0,0,0.55)]">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="absolute inset-0 h-full w-full scale-x-[-1] object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(212,245,106,0.18),transparent_24%),linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.02)_28%,rgba(0,0,0,0.92))]" />
          <div className="relative flex items-center justify-between px-4 pt-4 text-[10px] uppercase tracking-[0.12em] text-white/70">
            <span className="inline-flex items-center gap-1"><Radio size={11} /> Apex Studio</span>
            <span>{activeTemplate.durationSeconds}s</span>
          </div>

          <div className="relative mx-4 rounded-2xl border border-white/10 bg-white/[0.08] p-3 text-white shadow-2xl backdrop-blur-md">
            {mode === 'guided' ? (
              <>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-brand-primary">Pergunta da IA</p>
                <p className="mt-2 text-lg font-extrabold leading-tight">{question.prompt}</p>
                <p className="mt-2 text-xs text-white/60">Responda naturalmente. A IA junta as respostas em uma narrativa fluida.</p>
              </>
            ) : (
              <>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-brand-primary">
                  {teleprompterPaused ? 'Pausado pela voz' : 'Roteiro no ritmo da fala'}
                </p>
                <p className="mt-2 text-base font-bold leading-tight">{activeTemplate.hookOptions[selectedHook]}</p>
                <p className="mt-2 text-sm text-white/72">{line}</p>
              </>
            )}
          </div>

          <div className="relative mx-4 mb-4 space-y-2">
            {activeTemplate.overlays.slice(0, 2).map((overlay) => (
              <div key={overlay.label} className="rounded-2xl border border-white/10 bg-black/58 p-3 text-white backdrop-blur-md">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-brand-primary">{overlay.label}</p>
                <p className="mt-1 text-xs text-white/70">{overlay.detail}</p>
                {overlay.macros && (
                  <p className="mt-2 font-mono text-[11px] text-white/85">
                    {overlay.macros.kcal} kcal · P {overlay.macros.protein}g · C {overlay.macros.carbs}g · G {overlay.macros.fat}g
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Pill2 tone={isRecording ? 'danger' : stage === 'post' ? 'success' : 'accent'} soft={!isRecording} size="sm">
              {isRecording ? 'gravando' : stage === 'post' ? 'pos-producao pronta' : 'pronto para gravar'}
            </Pill2>
            <span className="text-xs text-text-muted">
              Modo: {activeTemplate.title.toLowerCase()} · {mode === 'guided' ? 'sem friccao' : 'teleprompter dinamico'}
            </span>
            {permissionError && <span className="text-xs font-semibold text-[var(--brand-red)]">{permissionError}</span>}
            {hasRecordedVideo && <Pill2 tone="success" soft size="xs">gravacao anexada ao pacote</Pill2>}
          </div>
          <div className="flex gap-2">
            {isRecording ? (
              <>
                <Btn2 tone="secondary" icon={teleprompterPaused ? <Play size={15} /> : <PauseCircle size={15} />} onClick={onPause}>
                  {teleprompterPaused ? 'Retomar' : 'Pausar'}
                </Btn2>
                <Btn2 icon={<Scissors size={15} />} onClick={onFinish}>
                  Finalizar e editar
                </Btn2>
              </>
            ) : (
              <>
                <Btn2 tone="secondary" icon={<RefreshCw size={15} />} onClick={() => void onPrepare()}>
                  Testar camera
                </Btn2>
                <Btn2 icon={<Camera size={16} />} onClick={onStart}>
                  Iniciar gravacao guiada
                </Btn2>
              </>
            )}
          </div>
        </div>
      </div>
    </Card2>
  )
}

function TemplatePanel({ selectedTemplate, onSelect }: { selectedTemplate: StudioTemplate['id']; onSelect: (id: StudioTemplate['id']) => void }) {
  return (
    <Card2>
      <SectionTitle2 accessory={<Pill2 tone="accent" soft size="xs">IA</Pill2>}>Templates de producao</SectionTitle2>
      <div className="flex flex-col gap-2">
        {STUDIO_TEMPLATES.map((template) => {
          const isActive = template.id === selectedTemplate
          return (
            <button
              key={template.id}
              type="button"
              onClick={() => onSelect(template.id)}
              className={
                'rounded-input border px-3 py-3 text-left transition-all ' +
                (isActive
                  ? 'border-brand-primary bg-brand-primary-soft-15 text-text-primary shadow-[0_0_0_1px_rgb(var(--color-primary-rgb)/0.18)]'
                  : 'border-[var(--color-border)] bg-[var(--material-control)] text-text-muted hover:border-[var(--color-border-mid)] hover:text-text-primary')
              }
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">{template.title}</p>
                  <p className="mt-1 text-xs opacity-75">{template.durationSeconds}s · {template.label}</p>
                </div>
                <ChevronRight size={15} className="mt-0.5 shrink-0 opacity-60" />
              </div>
              <p className="mt-2 text-xs opacity-70">{template.valuePromise}</p>
            </button>
          )
        })}
      </div>
    </Card2>
  )
}

function HookPanel({ activeTemplate, selectedHook, onSelect }: { activeTemplate: StudioTemplate; selectedHook: number; onSelect: (index: number) => void }) {
  return (
    <Card2>
      <SectionTitle2 accessory={<Pill2 tone="warning" soft size="xs">3s</Pill2>}>Ganchos sugeridos</SectionTitle2>
      <div className="space-y-2">
        {activeTemplate.hookOptions.map((hook, index) => (
          <button
            key={hook}
            type="button"
            onClick={() => onSelect(index)}
            className={
              'w-full rounded-input border px-3 py-2 text-left text-xs transition-colors ' +
              (selectedHook === index
                ? 'border-brand-primary bg-brand-primary-soft-15 text-text-primary'
                : 'border-[var(--color-border)] bg-[var(--material-control)] text-text-muted hover:text-text-primary')
            }
          >
            {hook}
          </button>
        ))}
      </div>
    </Card2>
  )
}

function TrendsPanel() {
  return (
    <Card2>
      <SectionTitle2 accessory={<Pill2 tone="success" soft size="xs">Trend tracker</Pill2>}>Ideias em alta</SectionTitle2>
      <div className="space-y-2">
        {TREND_SUGGESTIONS.map((item) => (
          <div key={item} className="rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2">
            <p className="text-xs font-semibold text-text-primary">{item}</p>
            <p className="mt-1 text-[11px] text-text-muted">Criar roteiro em 2 min · bom para Reels/TikTok</p>
          </div>
        ))}
      </div>
    </Card2>
  )
}

function RecentClipsPanel() {
  return (
    <Card2>
      <SectionTitle2>Ultimos clipes</SectionTitle2>
      <div className="flex flex-col">
        {RECENT_CLIPS.map((clip, index) => {
          const Icon = PLATFORM_META[clip.platform].icon
          return (
            <div key={clip.title} className={'flex items-center gap-2.5 py-2 ' + (index ? 'border-t border-[var(--color-border)]' : '')}>
              <Icon size={14} className="shrink-0 text-text-muted" />
              <p className="min-w-0 flex-1 truncate text-xs font-semibold text-text-primary">{clip.title}</p>
              <span className="shrink-0 font-mono text-[11px] text-text-muted">{clip.views}</span>
              <Pill2 tone={clip.trend === 'quente' ? 'warning' : 'success'} soft size="xs">{clip.trend}</Pill2>
            </div>
          )
        })}
      </div>
    </Card2>
  )
}

function PostProductionPanel({ activeTemplate, viralScore }: { activeTemplate: StudioTemplate; viralScore: number }) {
  const items = [
    { icon: Scissors, title: 'Corte inteligente', body: 'Remove silencio, repeticoes e vicios de linguagem mantendo respiracao natural.' },
    { icon: Layers3, title: 'Overlays nutricionais', body: 'Detecta alimentos citados e prepara cards de macros, calorias e contexto.' },
    { icon: Clapperboard, title: 'Auto B-roll', body: activeTemplate.bRoll.join(' · ') },
    { icon: Gauge, title: 'Predictive viral score', body: `${viralScore}/100 antes de publicar, com dica de ritmo e clareza.` },
  ]

  return (
    <Card2>
      <SectionTitle2 accessory={<Pill2 tone="success" soft size="xs">automatico</Pill2>}>Pos-producao IA</SectionTitle2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.title} className="rounded-input border border-[var(--color-border)] bg-[var(--material-control)] p-3">
            <item.icon size={16} className="text-brand-primary" />
            <p className="mt-2 text-sm font-bold text-text-primary">{item.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">{item.body}</p>
          </div>
        ))}
      </div>
    </Card2>
  )
}

function DistributionPanel({
  studioPackage,
  publicationHref,
  copied,
  hasRecordedVideo,
  onCopy,
  onPublish,
}: {
  studioPackage: ReturnType<typeof generateStudioPackage>
  publicationHref: string
  copied: boolean
  hasRecordedVideo: boolean
  onCopy: () => void
  onPublish: () => void
}) {
  return (
    <Card2>
      <SectionTitle2 accessory={<Pill2 tone="accent" soft size="xs">postagem</Pill2>}>Pacote final</SectionTitle2>
      <div className="rounded-input border border-[var(--color-border)] bg-[var(--color-bg2)] p-3">
        <p className="text-sm font-extrabold text-text-primary">{studioPackage.title}</p>
        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-text-muted">{studioPackage.caption}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {studioPackage.hashtags.slice(0, 6).map((tag) => (
            <span key={tag} className="inline-flex items-center gap-1 rounded-pill bg-brand-primary-soft-15 px-2 py-1 text-[10px] font-semibold text-brand-primary">
              <Hash size={10} /> {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2">
        {studioPackage.platforms.map((platform) => {
          const meta = PLATFORM_META[platform]
          return (
            <div key={platform} className="flex items-center gap-3 rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2">
              <meta.icon size={16} className="text-brand-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-text-primary">{meta.label}</p>
                <p className="truncate text-[11px] text-text-muted">{meta.status}</p>
              </div>
              <CheckCircle2 size={15} className="text-brand-primary" />
            </div>
          )
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Btn2 full icon={<Film size={15} />} onClick={onPublish}>
          {hasRecordedVideo ? 'Publicar gravacao' : 'Abrir area de postagem'}
        </Btn2>
        <Btn2 tone="secondary" full icon={<Copy size={15} />} onClick={onCopy}>
          {copied ? 'Copiado' : 'Copiar pacote'}
        </Btn2>
      </div>

      <a href={publicationHref} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-primary">
        Destino: Marketplace videos <ExternalLink size={12} />
      </a>
    </Card2>
  )
}

function ModeButton({ active, icon: Icon, label, onClick }: { active: boolean; icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        'inline-flex h-8 items-center gap-2 rounded-input border px-3 text-xs font-bold transition-all ' +
        (active
          ? 'border-brand-primary bg-brand-primary text-on-primary'
          : 'border-[var(--color-border)] bg-[var(--material-control)] text-text-muted hover:text-text-primary')
      }
    >
      <Icon size={14} />
      {label}
    </button>
  )
}
