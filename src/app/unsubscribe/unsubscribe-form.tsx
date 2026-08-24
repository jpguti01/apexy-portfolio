'use client';

import { useState } from 'react';

interface Props {
  token: string;
}

type Status = 'idle' | 'loading' | 'done' | 'invalid' | 'error';

export function UnsubscribeForm({ token }: Props) {
  const [status, setStatus] = useState<Status>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('loading');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/unsubscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      if (res.ok) {
        setStatus('done');
        return;
      }
      if (res.status === 404) {
        setStatus('invalid');
        return;
      }
      const body = await res.json().catch(() => ({}));
      setStatus('error');
      setErrorMsg((body as { error?: string }).error ?? 'Falha ao processar pedido.');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Falha de rede.');
    }
  }

  if (status === 'done') {
    return (
      <>
        <h1 className="font-syne text-3xl">Pronto.</h1>
        <p className="mt-4 text-base opacity-80">
          Você não vai mais receber emails de novidades e campanhas da Apexy.
          Emails de segurança e transacionais ligados à sua conta continuam ativos.
        </p>
        <p className="mt-6 text-sm opacity-60">
          Mudou de ideia?{' '}
          <a href="/preferencias/notificacoes" className="underline">
            Reative em Preferências
          </a>
          .
        </p>
      </>
    );
  }

  if (status === 'invalid') {
    return (
      <>
        <h1 className="font-syne text-2xl">Link inválido ou já usado</h1>
        <p className="mt-3 text-sm opacity-70">
          Se você acha que isso é um erro, entre em contato em{' '}
          <a href="mailto:apex@apexy.app" className="underline">
            apex@apexy.app
          </a>
          .
        </p>
      </>
    );
  }

  return (
    <>
      <h1 className="font-syne text-3xl">Descadastrar de novidades</h1>
      <p className="mt-4 text-base opacity-80">
        Confirme abaixo pra deixar de receber emails de novidades e campanhas
        da Apexy. Emails de segurança e transacionais (relacionados à sua
        conta) continuam ativos.
      </p>
      <form onSubmit={handleSubmit} className="mt-8">
        <button
          type="submit"
          disabled={status === 'loading'}
          className="rounded-xl bg-brand-primary px-5 py-3 font-semibold text-black disabled:opacity-50"
        >
          {status === 'loading' ? 'Processando…' : 'Confirmar descadastro'}
        </button>
      </form>
      {status === 'error' && errorMsg && (
        <p className="mt-4 text-sm text-red-600">{errorMsg}</p>
      )}
    </>
  );
}
