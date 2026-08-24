'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Loader2, Trash2, AlertTriangle, CheckCircle2, FileJson } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export function ExportDataCard() {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleExport() {
    setExporting(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch('/api/me/export', { method: 'POST' });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        setError(json.error ?? 'Não foi possível exportar agora.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `apexy-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setSuccess(true);
    } catch {
      setError('Falha de rede. Tente novamente.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-4">
      <header className="flex items-start gap-3">
        <div className="size-9 rounded-input bg-[var(--material-control)] grid place-items-center shrink-0">
          <FileJson size={16} className="text-text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="heading-card text-base">Exportar meus dados</h3>
          <p className="meta mt-0.5">
            Receba um arquivo JSON com tudo que temos sobre você — perfil, pacientes,
            consultas, pagamentos, conquistas e histórico.
          </p>
        </div>
      </header>

      <ul className="text-[12px] text-text-muted space-y-1 ml-12">
        <li className="flex gap-2"><span className="text-text-faint">•</span> Formato JSON estruturado, pronto pra ser lido por humano ou máquina</li>
        <li className="flex gap-2"><span className="text-text-faint">•</span> Inclui metadados de quando foi gerado e a base legal (LGPD art. 18, V)</li>
        <li className="flex gap-2"><span className="text-text-faint">•</span> Limite de 1 exportação a cada 24h por segurança</li>
      </ul>

      <div className="flex items-center gap-3 flex-wrap pt-1">
        <button
          onClick={handleExport}
          disabled={exporting}
          className="btn-primary w-auto px-4 py-2 text-sm inline-flex items-center gap-2 disabled:opacity-50"
        >
          {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
          {exporting ? 'Gerando arquivo…' : 'Baixar JSON'}
        </button>

        {success && (
          <span className="inline-flex items-center gap-1.5 text-[12px] text-brand-primary">
            <CheckCircle2 size={14} /> Pronto. Verifique seus downloads.
          </span>
        )}
        {error && (
          <span className="inline-flex items-center gap-1.5 text-[12px] text-danger">
            <AlertTriangle size={14} /> {error}
          </span>
        )}
      </div>
    </section>
  );
}

export function DeleteAccountCard() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch('/api/me/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: text }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? 'Não foi possível excluir agora.');
        setDeleting(false);
        return;
      }
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push('/login');
    } catch {
      setError('Falha de rede. Tente novamente.');
      setDeleting(false);
    }
  }

  function close() {
    if (deleting) return;
    setOpen(false);
    setText('');
    setError(null);
  }

  return (
    <section className="bg-surface border border-danger/30 rounded-card p-6 space-y-4">
      <header className="flex items-start gap-3">
        <div className="size-9 rounded-input bg-danger/10 grid place-items-center shrink-0">
          <AlertTriangle size={16} className="text-danger" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="heading-card text-base text-danger">Zona de perigo</h3>
          <p className="meta mt-0.5">
            Excluir sua conta é definitivo. Os dados são removidos permanentemente após 30 dias.
          </p>
        </div>
      </header>

      <ul className="text-[12px] text-text-muted space-y-1 ml-12">
        <li className="flex gap-2"><span className="text-text-faint">•</span> Seu perfil é anonimizado imediatamente (nome, telefone, CPF, foto)</li>
        <li className="flex gap-2"><span className="text-text-faint">•</span> Acesso ao sistema é revogado na hora — todas as sessões caem</li>
        <li className="flex gap-2"><span className="text-text-faint">•</span> Hard delete acontece em 30 dias (LGPD art. 18, VI)</li>
        <li className="flex gap-2"><span className="text-text-faint">•</span> Pra reverter nesse período, contate <a href="mailto:privacidade@apexy.app" className="text-brand-primary hover:underline">privacidade@apexy.app</a></li>
      </ul>

      <div className="pt-1">
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm rounded-input border border-danger/40 text-danger hover:bg-danger/5 transition-colors"
        >
          <Trash2 size={14} /> Excluir minha conta
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/60 backdrop-blur-sm p-4"
          onClick={close}
        >
          <div
            className="bg-surface border border-[var(--color-border)] rounded-card max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-start gap-3">
              <div className="size-9 rounded-input bg-danger/10 grid place-items-center shrink-0">
                <AlertTriangle size={16} className="text-danger" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="font-syne text-lg font-bold text-text-primary">
                  Excluir conta permanentemente?
                </h2>
                <p className="text-[12px] text-text-muted mt-1">
                  Esta ação não pode ser desfeita após 30 dias. Confirme digitando{' '}
                  <span className="font-mono font-semibold text-text-primary">EXCLUIR</span> abaixo.
                </p>
              </div>
            </header>

            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="EXCLUIR"
              autoFocus
              disabled={deleting}
              className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none focus:border-danger/50 font-mono"
            />

            {error && (
              <p className="text-[12px] text-danger flex items-center gap-1.5">
                <AlertTriangle size={12} /> {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-hairline)]">
              <button
                onClick={close}
                disabled={deleting}
                className="btn-secondary px-4 py-2 text-sm disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={text !== 'EXCLUIR' || deleting}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm rounded-input bg-danger text-white hover:bg-danger/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                {deleting ? 'Excluindo…' : 'Confirmar exclusão'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
