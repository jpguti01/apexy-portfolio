import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/lib/test-setup.ts'],
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'tests/**/*.test.ts', 'scripts/**/*.test.mjs'],
    // Vitest 4.x + Node 24 + Windows: pool padrão (threads) corrompe runner
    // quando inicia 94+ workers em paralelo. Forks usa processos (mais estável)
    // e singleFork serializa, garantindo init limpo.
    pool: 'forks',
    // @ts-expect-error vitest 4 runtime aceita `forks` top-level mas tipos ainda
    // não foram atualizados (https://vitest.dev/guide/migration#pool-rework).
    forks: {
      singleFork: true,
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/lib/**/*.ts', 'src/app/api/**/*.ts'],
      thresholds: {
        statements: 20,
        branches: 15,
        functions: 30,
        lines: 20,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      'server-only': path.resolve(__dirname, './src/lib/server-only-mock.ts'),
    },
  },
});
