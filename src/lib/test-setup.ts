import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Mock 'server-only' package — used in server code but breaks vitest without install
vi.mock('server-only', () => ({}));

// jsdom não implementa window.matchMedia por padrão.
// Mock no-op (não-matching) — testes que precisam de comportamento específico
// devem sobrescrever via Object.defineProperty no próprio teste.
if (typeof window !== 'undefined' && !window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
    configurable: true,
    writable: true,
  });
}

// Mock global do next-intl pra testes que renderizam componentes consumidores
// (useTranslations, useLocale) sem precisar embrulhar em <NextIntlClientProvider>.
// Tests específicos do i18n (ex: locale-menu-button.test.tsx) sobrescrevem este
// mock com vi.mock no topo do arquivo.
vi.mock('next-intl', () => ({
  useLocale: () => 'pt-BR',
  useMessages: () => ({ legacy: {} }),
  useTranslations: (namespace?: string) => {
    const translator = ((key: string, params?: Record<string, unknown>) => {
      // Retorna a chave qualificada (ex: "today.greeting") com params interpolados se houver.
      const fullKey = namespace ? `${namespace}.${key}` : key;
      if (!params) return fullKey;
      return `${fullKey}(${JSON.stringify(params)})`;
    }) as ((key: string, params?: Record<string, unknown>) => string) & { has: (key: string) => boolean };
    translator.has = () => true;
    return translator;
  },
  useFormatter: () => ({
    dateTime: (date: Date) => date.toISOString(),
    number: (num: number) => String(num),
    relativeTime: (date: Date) => date.toISOString(),
  }),
  NextIntlClientProvider: ({ children }: { children: React.ReactNode }) => children,
}));
