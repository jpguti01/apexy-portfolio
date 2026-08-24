import { requirePortal } from '@/lib/auth/require';
import { VideoUploader } from '@/components/marketplace/video-uploader';

export const dynamic = 'force-dynamic';

export default async function PatientPulseVideoPage() {
  await requirePortal('patient');

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4 pb-28">
      <header className="space-y-2">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-brand-primary">
          Apexy Pulse
        </p>
        <h1 className="font-syne text-2xl font-black text-text-primary">
          Publicar vídeo curto
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-text-muted">
          Poste execução de exercício, rotina, progresso ou dica rápida. Vídeos claros e úteis entram no feed vertical da comunidade.
        </p>
      </header>

      <VideoUploader kind="short" doneHref="/catalogo/videos" />
    </div>
  );
}
