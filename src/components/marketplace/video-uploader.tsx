'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, Film, X, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';

type Phase = 'select' | 'preparing' | 'uploading' | 'metadata' | 'submitting' | 'done' | 'error';

export function VideoUploader({
  kind = 'lesson',
  uploadUrlEndpoint = '/api/marketplace/videos/upload-url',
  registerEndpoint = '/api/marketplace/videos',
  doneHref = '/marketplace/conteudo?tab=videos',
  initialTitle = '',
  initialDescription = '',
  initialHashtags = '',
  initialFile = null,
}: {
  kind?: 'lesson' | 'short';
  uploadUrlEndpoint?: string;
  registerEndpoint?: string;
  doneHref?: string;
  initialTitle?: string;
  initialDescription?: string;
  initialHashtags?: string;
  initialFile?: File | null;
}) {
  const t = useTranslations('doctor.marketplace.video_uploader');
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('select');
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [storagePath, setStoragePath] = useState<string | null>(null);
  const [thumbBlob, setThumbBlob] = useState<Blob | null>(null);
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [hashtags, setHashtags] = useState(initialHashtags);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setPhase('select');
    setFile(null);
    setProgress(0);
    setStoragePath(null);
    setThumbBlob(null);
    setThumbUrl(null);
    setDuration(null);
    setDimensions(null);
    setTitle(initialTitle);
    setDescription(initialDescription);
    setHashtags(initialHashtags);
    setError(null);
  };

  const tagSlugs = hashtags
    .split(/[\s,]+/)
    .map((tag) => tag.trim().replace(/^#/, '').toLowerCase())
    .map((tag) => tag.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
    .map((tag) => tag.replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, ''))
    .filter(Boolean)
    .slice(0, 8);

  const onFileSelect = async (f: File) => {
    setError(null);
    if (!f.type.startsWith('video/')) {
      setError(t('errors.invalid_type'));
      return;
    }
    if (f.size > 524288000) {
      setError(t('errors.too_large'));
      return;
    }
    setFile(f);
    setPhase('preparing');

    // Load video metadata and extract a thumbnail before upload.
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    const objUrl = URL.createObjectURL(f);
    video.src = objUrl;

    try {
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('video_load_failed'));
      });

      setDuration(Math.round(video.duration));
      setDimensions({ width: video.videoWidth, height: video.videoHeight });

      // Jump near the beginning to capture a representative frame.
      video.currentTime = Math.min(1, video.duration / 2);
      await new Promise<void>((resolve) => {
        video.onseeked = () => resolve();
      });

      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0);
        await new Promise<void>((resolve) => {
          canvas.toBlob(
            (blob) => {
              if (blob) {
                setThumbBlob(blob);
                setThumbUrl(URL.createObjectURL(blob));
              }
              resolve();
            },
            'image/jpeg',
            0.85,
          );
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'preview_failed');
      setPhase('error');
      URL.revokeObjectURL(objUrl);
      return;
    }

    URL.revokeObjectURL(objUrl);

    // Inicia upload
    await uploadFile(f);
  };

  const uploadFile = async (f: File) => {
    setPhase('uploading');
    setProgress(0);

    try {
      const urlRes = await fetch(uploadUrlEndpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ filename: f.name }),
      });
      if (!urlRes.ok) throw new Error('signed_url_failed');
      const { signedUrl, path } = await urlRes.json();

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', signedUrl);
        xhr.setRequestHeader('Content-Type', f.type);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () =>
          xhr.status >= 200 && xhr.status < 300
            ? resolve()
            : reject(new Error(`upload_${xhr.status}`));
        xhr.onerror = () => reject(new Error('upload_network_error'));
        xhr.send(f);
      });

      setStoragePath(path);
      setPhase('metadata');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'upload_failed');
      setPhase('error');
    }
  };

  const submit = async () => {
    if (!storagePath || !file) return;
    setPhase('submitting');
    setError(null);

    let thumbnailUrl: string | null = null;

    // Thumbnail upload is optional; failure should not block video publishing.
    if (thumbBlob) {
      try {
        const thumbName = file.name.replace(/\.[^.]+$/, '.jpg');
        const thumbRes = await fetch(uploadUrlEndpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ filename: `thumb-${thumbName}` }),
        });
        if (thumbRes.ok) {
          const { signedUrl, path: thumbPath } = await thumbRes.json();
          await fetch(signedUrl, {
            method: 'PUT',
            headers: { 'Content-Type': 'image/jpeg' },
            body: thumbBlob,
          });
          const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
          thumbnailUrl = `${baseUrl}/storage/v1/object/public/lesson-videos/${thumbPath}`;
        }
      } catch {
        // Optional thumbnail - continue without it.
      }
    }

    try {
      const res = await fetch(registerEndpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          kind,
          title: title.trim(),
          description: description.trim() || null,
          storage_path: storagePath,
          thumbnail_url: thumbnailUrl,
          duration_seconds: duration,
          file_size_bytes: file.size,
          width_px: dimensions?.width ?? null,
          height_px: dimensions?.height ?? null,
          tag_slugs: tagSlugs,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'register_failed');
      setPhase('done');
      router.push(doneHref);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'register_failed');
      setPhase('error');
    }
  };

  return (
    <div className="space-y-4">
      {phase === 'select' && (
        <div
          className="apex-card border-dashed border-2 p-8 text-center cursor-pointer hover:border-brand-primary transition-colors"
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files[0];
            if (f) onFileSelect(f);
          }}
        >
          <Film size={48} className="text-text-muted mx-auto mb-2" />
          <p className="text-sm font-medium">{t('select_title')}</p>
          <p className="text-xs text-text-muted mt-1">{t('select_hint')}</p>
          <input
            ref={fileRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            onChange={(e) => e.target.files?.[0] && onFileSelect(e.target.files[0])}
            className="hidden"
          />
        </div>
      )}

      {(phase === 'preparing' || phase === 'uploading') && (
        <div className="apex-card p-6 space-y-3">
          <div className="flex items-center gap-3">
            <Upload size={20} className="text-brand-primary animate-pulse" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{file?.name}</p>
              <p className="text-xs text-text-muted">
                {phase === 'preparing' ? t('preparing') : t('uploading', { progress })}
              </p>
            </div>
          </div>
          <div className="h-1 bg-[var(--material-control)] rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-primary transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {(phase === 'metadata' || phase === 'submitting') && (
        <div className="space-y-3">
          {thumbUrl && (
            <div className="rounded-xl overflow-hidden bg-black aspect-video relative">
              { }
              <img src={thumbUrl} alt="" className="w-full h-full object-cover" />
              <span className="absolute top-2 right-2 text-[9px] px-2 py-0.5 rounded-full bg-brand-primary text-bg-app font-bold inline-flex items-center gap-1">
                <Sparkles size={9} /> {t('thumbnail')}
              </span>
            </div>
          )}
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('placeholders.title')}
            maxLength={120}
            className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-3"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('placeholders.description')}
            maxLength={2000}
            rows={4}
            className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-3"
          />
          {initialFile && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                void onFileSelect(initialFile);
              }}
              className="mt-4 rounded-full bg-brand-primary px-4 py-2 text-sm font-semibold text-bg-app"
            >
              {t('use_studio_recording')}
            </button>
          )}
          <input
            value={hashtags}
            onChange={(e) => setHashtags(e.target.value)}
            placeholder="#hipertrofia #perna #mobilidade"
            maxLength={160}
            className="w-full text-sm bg-[var(--material-control)] border border-[var(--color-border)] rounded-lg p-3"
          />
          {tagSlugs.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tagSlugs.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-brand-primary-soft-15 px-2 py-1 text-[11px] font-semibold text-brand-primary"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={submit}
              disabled={phase === 'submitting' || title.trim().length < 3}
              className="text-sm px-4 py-2 rounded-full bg-brand-primary text-bg-app font-medium disabled:opacity-50"
            >
              {phase === 'submitting' ? t('publishing') : t('publish')}
            </button>
            <button
              type="button"
              onClick={reset}
              className="text-sm text-text-muted px-3 py-2 inline-flex items-center gap-1"
            >
              <X size={14} /> {t('restart')}
            </button>
          </div>
        </div>
      )}

      {phase === 'error' && (
        <div className="apex-card p-4 border-l-2 border-red-400">
          <p className="text-sm text-red-400">{t('error_label', { error: error ?? 'unknown_error' })}</p>
          <button onClick={reset} className="mt-2 text-xs text-brand-primary underline">
            {t('try_again')}
          </button>
        </div>
      )}
    </div>
  );
}
