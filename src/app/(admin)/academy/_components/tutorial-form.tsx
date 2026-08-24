'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Sparkles, ListOrdered, Upload, FileAudio2, Star } from 'lucide-react';

export type TutorialFormInitial = {
  id?: string;
  slug?: string;
  title?: string;
  description?: string;
  kind?: 'long_form' | 'quick_tip';
  audience?: 'patient' | 'doctor' | 'both';
  keywords?: string[];
  route_match?: string[];
  is_essential?: boolean;
  bunny_video_id?: string | null;
  bunny_thumbnail_url?: string | null;
  video_path?: string | null;
  thumbnail_path?: string | null;
  transcript_text?: string | null;
  duration_sec?: number;
  qna_enabled?: boolean;
  required_tier?: 'free' | 'pro' | 'master';
  published_at?: string | null;
  chapters?: { slug: string; title: string; start_sec: number; end_sec: number; position: number }[];
};

export function TutorialForm({ initial = {}, mode }: { initial?: TutorialFormInitial; mode: 'create' | 'edit' }) {
  const router = useRouter();
  const [form, setForm] = useState({
    slug: initial.slug ?? '',
    title: initial.title ?? '',
    description: initial.description ?? '',
    kind: initial.kind ?? 'long_form' as const,
    audience: initial.audience ?? 'both' as const,
    keywords: (initial.keywords ?? []).join(', '),
    route_match: (initial.route_match ?? []).join(', '),
    is_essential: initial.is_essential ?? false,
    bunny_video_id: initial.bunny_video_id ?? '',
    bunny_thumbnail_url: initial.bunny_thumbnail_url ?? '',
    video_path: initial.video_path ?? '',
    thumbnail_path: initial.thumbnail_path ?? '',
    duration_sec: initial.duration_sec ?? 60,
    qna_enabled: initial.qna_enabled ?? true,
    required_tier: initial.required_tier ?? 'free' as const,
    published_at: initial.published_at ?? '',
  });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [aiStatus, setAiStatus] = useState<{ kind: string; state: string; detail?: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  const tutorialId = initial.id;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('loading');
    setMessage('');
    try {
      const body = {
        ...form,
        keywords: form.keywords.split(',').map((k) => k.trim()).filter(Boolean),
        route_match: form.route_match.split(',').map((r) => r.trim()).filter(Boolean),
        duration_sec: Number(form.duration_sec),
        published_at: form.published_at || null,
        bunny_thumbnail_url: form.bunny_thumbnail_url || null,
        bunny_video_id: form.bunny_video_id || null,
        video_path: form.video_path || null,
        thumbnail_path: form.thumbnail_path || null,
      };
      const url = mode === 'create' ? '/api/admin/tutorials' : `/api/admin/tutorials/${initial.id}`;
      const method = mode === 'create' ? 'POST' : 'PATCH';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'erro');
      setStatus('success');
      setMessage('Salvo!');
      if (mode === 'create') router.push(`/admin/academy/${form.slug}/edit`);
      else router.refresh();
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : 'erro desconhecido');
    }
  }

  async function uploadVideo(file: File) {
    if (!tutorialId) {
      alert('Salve o tutorial primeiro pra obter um ID antes de fazer upload.');
      return;
    }
    setUploading(true);
    try {
      const ext = (file.name.split('.').pop() ?? 'mp4').toLowerCase();
      const sigRes = await fetch('/api/admin/tutorials/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tutorialId, kind: 'video', ext }),
      });
      const sig = await sigRes.json();
      if (!sigRes.ok) throw new Error(sig.error ?? 'upload-url failed');
      // Supabase signed upload URL — PUT direto
      const putRes = await fetch(sig.url, {
        method: 'PUT',
        headers: { 'Content-Type': file.type || 'video/mp4', 'x-upsert': 'true' },
        body: file,
      });
      if (!putRes.ok) throw new Error(`upload failed: ${putRes.status}`);
      // Atualiza form + persiste no DB
      setForm((f) => ({ ...f, video_path: sig.path }));
      await fetch(`/api/admin/tutorials/${tutorialId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ video_path: sig.path, video_mime: file.type, video_size_bytes: file.size }),
      });
      setMessage(`Vídeo enviado: ${sig.path}`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'upload erro');
    } finally {
      setUploading(false);
    }
  }

  async function runAi(endpoint: string, label: string, payload?: Record<string, unknown>) {
    if (!tutorialId) {
      alert('Salve o tutorial primeiro.');
      return;
    }
    setAiStatus({ kind: label, state: 'running' });
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tutorialId, ...(payload ?? {}) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiStatus({ kind: label, state: 'error', detail: data.error ?? 'falhou' });
      } else {
        setAiStatus({ kind: label, state: 'done', detail: JSON.stringify(data).slice(0, 200) });
        router.refresh();
      }
    } catch (err) {
      setAiStatus({ kind: label, state: 'error', detail: err instanceof Error ? err.message : 'erro' });
    }
  }

  return (
    <form onSubmit={submit} className="apex-card space-y-3 p-6 max-w-2xl">
      <label className="block text-sm">Slug
        <input className="inp mt-1 w-full" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required />
      </label>
      <label className="block text-sm">Título
        <input className="inp mt-1 w-full" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
      </label>
      <label className="block text-sm">Descrição
        <textarea className="inp mt-1 w-full" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </label>
      <div className="grid grid-cols-3 gap-3">
        <label className="block text-sm">Kind
          <select className="inp mt-1 w-full" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as 'long_form'|'quick_tip' })}>
            <option value="long_form">long_form</option>
            <option value="quick_tip">quick_tip</option>
          </select>
        </label>
        <label className="block text-sm">Audience
          <select className="inp mt-1 w-full" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value as 'patient'|'doctor'|'both' })}>
            <option value="patient">patient</option>
            <option value="doctor">doctor</option>
            <option value="both">both</option>
          </select>
        </label>
        <label className="block text-sm">Tier
          <select className="inp mt-1 w-full" value={form.required_tier} onChange={(e) => setForm({ ...form, required_tier: e.target.value as 'free'|'pro'|'master' })}>
            <option value="free">free</option>
            <option value="pro">pro</option>
            <option value="master">master</option>
          </select>
        </label>
      </div>
      <label className="block text-sm">Keywords (vírgula-separadas)
        <input className="inp mt-1 w-full" value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} placeholder="agenda, slot, criar" />
      </label>
      <label className="block text-sm">Route match (vírgula-separadas)
        <input className="inp mt-1 w-full" value={form.route_match} onChange={(e) => setForm({ ...form, route_match: e.target.value })} placeholder="/agenda, /agenda/*" />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.is_essential} onChange={(e) => setForm({ ...form, is_essential: e.target.checked })} />
          <Star size={14} className="text-brand-primary" fill="currentColor" aria-hidden="true" />
          Essencial
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.qna_enabled} onChange={(e) => setForm({ ...form, qna_enabled: e.target.checked })} />
          Q&amp;A habilitado
        </label>
      </div>

      <fieldset className="rounded-xl border border-[var(--color-border,rgba(255,255,255,0.1))] p-4 space-y-3">
        <legend className="text-xs uppercase tracking-wider text-text-muted px-2">Fonte do vídeo</legend>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">video_path (Supabase Storage)
            <input className="inp mt-1 w-full font-mono text-xs" value={form.video_path} onChange={(e) => setForm({ ...form, video_path: e.target.value })} placeholder="auto após upload" />
          </label>
          <label className="block text-sm">Duração (seg)
            <input type="number" min={1} className="inp mt-1 w-full" value={form.duration_sec} onChange={(e) => setForm({ ...form, duration_sec: Number(e.target.value) })} required />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">thumbnail_path
            <input className="inp mt-1 w-full font-mono text-xs" value={form.thumbnail_path} onChange={(e) => setForm({ ...form, thumbnail_path: e.target.value })} />
          </label>
          <label className="block text-sm">Bunny video ID (legacy)
            <input className="inp mt-1 w-full font-mono text-xs" value={form.bunny_video_id} onChange={(e) => setForm({ ...form, bunny_video_id: e.target.value })} placeholder="(opcional)" />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            onChange={(e) => e.target.files?.[0] && uploadVideo(e.target.files[0])}
            disabled={uploading || !tutorialId}
            className="hidden"
            id="video-upload"
          />
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-primary/10 border border-brand-primary/30 px-3 py-1.5 text-xs font-semibold text-brand-primary">
            {uploading ? <Loader2 className="size-3 animate-spin" /> : <Upload className="size-3" />}
            {uploading ? 'Enviando...' : 'Upload vídeo'}
          </span>
          <span className="text-xs text-text-muted">{tutorialId ? 'até 500MB' : '(salve antes pra obter ID)'}</span>
        </label>
      </fieldset>

      {tutorialId && (
        <fieldset className="rounded-xl border border-[var(--color-border,rgba(255,255,255,0.1))] p-4 space-y-2">
          <legend className="text-xs uppercase tracking-wider text-text-muted px-2">Pipeline IA</legend>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => runAi('/api/academy/transcribe', 'transcribe')}
              disabled={!form.video_path || aiStatus?.state === 'running'}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              title="Whisper transcreve o vídeo → salva transcript + VTT"
            >
              {aiStatus?.kind === 'transcribe' && aiStatus?.state === 'running' ? <Loader2 className="size-3 animate-spin" /> : <FileAudio2 className="size-3" />}
              Transcrever (Whisper)
            </button>
            <button
              type="button"
              onClick={() => runAi('/api/academy/auto-chapters', 'chapters', { replace: true })}
              disabled={aiStatus?.state === 'running'}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              title="Claude gera capítulos do transcript"
            >
              {aiStatus?.kind === 'chapters' && aiStatus?.state === 'running' ? <Loader2 className="size-3 animate-spin" /> : <ListOrdered className="size-3" />}
              Gerar capítulos (Claude)
            </button>
          </div>
          {aiStatus && (
            <p className={`text-xs mt-2 ${aiStatus.state === 'error' ? 'text-red-400' : aiStatus.state === 'done' ? 'text-green-400' : 'text-text-muted'}`}>
              {aiStatus.state === 'running' && <Sparkles className="inline size-3 mr-1" />}
              {aiStatus.kind}: {aiStatus.state} {aiStatus.detail ? `· ${aiStatus.detail}` : ''}
            </p>
          )}
        </fieldset>
      )}

      <label className="block text-sm">Published at (ISO timestamp ou vazio pra rascunho)
        <input className="inp mt-1 w-full" value={form.published_at} onChange={(e) => setForm({ ...form, published_at: e.target.value })} placeholder="2026-05-28T12:00:00Z" />
      </label>
      <button type="submit" disabled={status === 'loading'} className="rounded-full bg-brand-primary px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
        {status === 'loading' ? 'Salvando...' : mode === 'create' ? 'Criar' : 'Salvar'}
      </button>
      {message && (
        <p className={status === 'error' ? 'text-red-400 text-sm' : 'text-green-400 text-sm'}>{message}</p>
      )}
    </form>
  );
}
