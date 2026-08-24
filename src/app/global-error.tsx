'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

type ErrorLocale = 'pt-BR' | 'en' | 'es' | 'fr' | 'de' | 'zh-CN';

const ERROR_COPY: Record<ErrorLocale, { title: string; detail: string; reload: string; back: string }> = {
  'pt-BR': {
    title: 'Esta p\u00e1gina n\u00e3o p\u00f4de ser carregada',
    detail: 'Tente novamente. Se o problema continuar, volte para a p\u00e1gina anterior.',
    reload: 'Recarregar',
    back: 'Voltar',
  },
  en: {
    title: "This page couldn't load",
    detail: 'Try again. If the problem continues, return to the previous page.',
    reload: 'Reload',
    back: 'Back',
  },
  es: {
    title: 'Esta p\u00e1gina no se pudo cargar',
    detail: 'Int\u00e9ntalo de nuevo. Si el problema contin\u00faa, vuelve a la p\u00e1gina anterior.',
    reload: 'Recargar',
    back: 'Volver',
  },
  fr: {
    title: "Cette page n'a pas pu \u00eatre charg\u00e9e",
    detail: 'R\u00e9essayez. Si le probl\u00e8me persiste, revenez \u00e0 la page pr\u00e9c\u00e9dente.',
    reload: 'Recharger',
    back: 'Retour',
  },
  de: {
    title: 'Diese Seite konnte nicht geladen werden',
    detail: 'Versuchen Sie es erneut. Falls das Problem bleibt, gehen Sie zur vorherigen Seite zur\u00fcck.',
    reload: 'Neu laden',
    back: 'Zur\u00fcck',
  },
  'zh-CN': {
    title: '\u6b64\u9875\u9762\u65e0\u6cd5\u52a0\u8f7d',
    detail: '\u8bf7\u91cd\u8bd5\u3002\u5982\u679c\u95ee\u9898\u4ecd\u7136\u5b58\u5728\uff0c\u8bf7\u8fd4\u56de\u4e0a\u4e00\u9875\u3002',
    reload: '\u91cd\u65b0\u52a0\u8f7d',
    back: '\u8fd4\u56de',
  },
};

function resolveErrorLocale(): ErrorLocale {
  if (typeof document === 'undefined') return 'pt-BR';
  const cookieLocale = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith('apex.locale='))
    ?.split('=')[1];
  if (cookieLocale && cookieLocale in ERROR_COPY) return cookieLocale as ErrorLocale;

  const language = navigator.language.toLowerCase();
  if (language.startsWith('pt')) return 'pt-BR';
  if (language.startsWith('es')) return 'es';
  if (language.startsWith('fr')) return 'fr';
  if (language.startsWith('de')) return 'de';
  if (language.startsWith('zh')) return 'zh-CN';
  return 'en';
}

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  const locale = resolveErrorLocale();
  const copy = ERROR_COPY[locale];

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="flex min-h-screen items-center justify-center bg-[#0b0b0c] px-6 text-white">
        <main className="max-w-md text-center">
          <h1 suppressHydrationWarning className="font-syne text-2xl font-bold">{copy.title}</h1>
          <p suppressHydrationWarning className="mt-3 text-sm text-white/65">{copy.detail}</p>
          <div className="mt-6 flex justify-center gap-3">
            <button suppressHydrationWarning type="button" onClick={reset} className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-black">{copy.reload}</button>
            <button suppressHydrationWarning type="button" onClick={() => history.back()} className="rounded-md border border-white/20 px-4 py-2 text-sm font-semibold">{copy.back}</button>
          </div>
        </main>
      </body>
    </html>
  );
}
