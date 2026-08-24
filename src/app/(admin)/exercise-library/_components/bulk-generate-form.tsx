'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Link2, Loader2, Search, SkipForward, Sparkles, XCircle } from 'lucide-react';

type Result = {
  name: string;
  status: 'created' | 'skipped_duplicate' | 'failed';
  id?: string;
  error?: string;
  confidence?: number;
};

type ScanCandidate = {
  url: string;
  provider: string;
  name: string;
  alternateName: string | null;
  bodyPart: string | null;
  hint: string | null;
  warnings: string[];
};

type ScanFailure = {
  url: string;
  error: string;
};

export function BulkGenerateForm() {
  const router = useRouter();
  const [names, setNames] = useState('');
  const [urls, setUrls] = useState('');
  const [scanLoading, setScanLoading] = useState(false);
  const [scanResults, setScanResults] = useState<{
    candidates: ScanCandidate[];
    failed: ScanFailure[];
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Result[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function scanUrls() {
    const list = urls.split(/\n|,|;/).map((url) => url.trim()).filter(Boolean);
    if (list.length === 0) {
      setError('Cole pelo menos 1 URL.');
      return;
    }
    if (list.length > 20) {
      setError('Cap em 20 URLs por varredura.');
      return;
    }
    setScanLoading(true);
    setError(null);
    setScanResults(null);
    try {
      const res = await fetch('/api/admin/exercise-library/scan-urls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls: list }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'erro ao escanear URLs');
        return;
      }
      const candidates = (data.candidates ?? []) as ScanCandidate[];
      const failed = (data.failed ?? []) as ScanFailure[];
      setScanResults({ candidates, failed });
      if (candidates.length > 0) {
        const current = names.split(/\n|;/).map((name) => name.trim()).filter(Boolean);
        const merged = new Map(current.map((name) => [name.toLowerCase(), name]));
        for (const candidate of candidates) {
          merged.set(candidate.name.toLowerCase(), candidate.name);
        }
        setNames(Array.from(merged.values()).join('\n'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'erro ao escanear URLs');
    } finally {
      setScanLoading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const list = names.split(/\n|;/).map((n) => n.trim()).filter(Boolean);
    if (list.length === 0) {
      setError('Cole pelo menos 1 nome.');
      return;
    }
    if (list.length > 15) {
      setError('Cap em 15 por batch — divida em mais chamadas.');
      return;
    }
    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const res = await fetch('/api/admin/exercise-library/bulk-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ names: list }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'erro');
      } else {
        setResults(data.results ?? []);
        setNames('');
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'erro');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <section className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 space-y-3">
        <div className="flex items-start gap-2">
          <Link2 className="size-4 text-brand-primary mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-text-default">Escanear links de exercícios</p>
            <p className="text-xs text-text-muted">
              Suporte inicial: appbefit.com e smartworkout.app. O scanner importa nomes e contexto técnico; mídias de terceiros ficam fora.
            </p>
          </div>
        </div>
        <textarea
          value={urls}
          onChange={(e) => setUrls(e.target.value)}
          rows={3}
          placeholder={`https://appbefit.com/exercises/chest-press-machine/\nhttps://smartworkout.app/pt/biblioteca-de-exercícios/peito/supino-inclinado-com-barra`}
          className="w-full rounded-xl bg-black/20 border border-white/[0.08] p-3 text-xs font-mono outline-none focus:border-brand-primary"
          disabled={scanLoading || loading}
        />
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs text-text-muted">
            {urls.split(/\n|,|;/).filter((url) => url.trim()).length} / 20 URLs
          </span>
          <button
            type="button"
            onClick={() => void scanUrls()}
            disabled={scanLoading || loading || !urls.trim()}
            className="btn-secondary px-3 py-2 text-xs inline-flex items-center gap-2 disabled:opacity-40"
          >
            {scanLoading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
            {scanLoading ? 'Escaneando...' : 'Escanear URLs'}
          </button>
        </div>

        {scanResults && (
          <div className="space-y-2 text-xs">
            {scanResults.candidates.length > 0 && (
              <div className="rounded-lg border border-brand-primary/20 bg-brand-primary/5 p-2">
                <p className="font-semibold text-text-default">
                  {scanResults.candidates.length} exercício(s) encontrado(s) e adicionados à lista.
                </p>
                <ul className="mt-1 space-y-1 text-text-muted">
                  {scanResults.candidates.map((candidate) => (
                    <li key={candidate.url} className="font-mono">
                      {candidate.name}
                      {candidate.alternateName ? ` · ${candidate.alternateName}` : ''}
                      {candidate.bodyPart ? ` · ${candidate.bodyPart}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {scanResults.failed.length > 0 && (
              <details className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-2 text-amber-200">
                <summary className="cursor-pointer font-semibold">
                  {scanResults.failed.length} link(s) não escaneados
                </summary>
                <ul className="mt-1 space-y-1 font-mono">
                  {scanResults.failed.map((failure) => (
                    <li key={failure.url}>
                      {failure.url} · {failure.error}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </section>

      <textarea
        value={names}
        onChange={(e) => setNames(e.target.value)}
        rows={5}
        placeholder={`Supino reto com barra\nAgachamento livre\nRemada curvada com barra\nFlexão diamante\nLevantamento terra`}
        className="w-full rounded-xl bg-white/[0.02] border border-white/[0.08] p-3 text-sm font-mono outline-none focus:border-brand-primary"
        disabled={loading}
      />
      <div className="flex items-center justify-between flex-wrap gap-2">
        <span className="text-xs text-text-muted">
          {names.split(/\n|;/).filter((s) => s.trim()).length} / 15 exercícios
        </span>
        <button
          type="submit"
          disabled={loading || !names.trim()}
          className="rounded-full bg-brand-primary text-black px-4 py-2 text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-40"
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          {loading ? 'Gerando...' : 'Gerar com Apex'}
        </button>
      </div>

      {error && (
        <p className="flex items-center gap-2 text-sm text-red-400 bg-red-400/10 p-2 rounded-md">
          <AlertTriangle className="size-4" />
          {error}
        </p>
      )}

      {results && (
        <div className="space-y-1 text-xs">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            <span className="inline-flex items-center gap-1 text-brand-primary">
              <CheckCircle2 className="size-3.5" />
              {results.filter((r) => r.status === 'created').length} criados
            </span>
            <span className="text-text-muted">·</span>
            <span className="inline-flex items-center gap-1 text-text-muted">
              <SkipForward className="size-3.5" />
              {results.filter((r) => r.status === 'skipped_duplicate').length} duplicados
            </span>
            <span className="text-text-muted">·</span>
            <span className="inline-flex items-center gap-1 text-red-400">
              <XCircle className="size-3.5" />
              {results.filter((r) => r.status === 'failed').length} falharam
            </span>
          </p>
          <details className="text-text-muted">
            <summary className="cursor-pointer hover:text-text-default">Ver detalhes</summary>
            <ul className="mt-2 space-y-1 max-h-40 overflow-y-auto">
              {results.map((r, i) => (
                <li key={i} className="font-mono">
                  {r.status === 'created' && <CheckCircle2 className="mr-1 inline size-3 text-brand-primary" />}
                  {r.status === 'skipped_duplicate' && <SkipForward className="mr-1 inline size-3 text-text-muted" />}
                  {r.status === 'failed' && <XCircle className="mr-1 inline size-3 text-red-400" />}
                  {r.name}
                  {r.confidence && <span className="text-text-muted"> ({Math.round(r.confidence * 100)}%)</span>}
                  {r.error && <span className="text-red-400"> · {r.error}</span>}
                </li>
              ))}
            </ul>
          </details>
        </div>
      )}
    </form>
  );
}
