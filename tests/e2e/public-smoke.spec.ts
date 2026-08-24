import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import ptMessages from '../../messages/pt-BR/common.json';
import enMessages from '../../messages/en/common.json';
import esMessages from '../../messages/es/common.json';
import frMessages from '../../messages/fr/common.json';
import deMessages from '../../messages/de/common.json';
import zhMessages from '../../messages/zh-CN/common.json';

const localeCases = [
  ['pt-BR', ptMessages],
  ['en', enMessages],
  ['es', esMessages],
  ['fr', frMessages],
  ['de', deMessages],
  ['zh-CN', zhMessages],
] as const;

test('login loads without an uncaught page error', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const response = await page.goto('/login');
  expect(response?.status()).toBeLessThan(500);
  await expect(page.locator('body')).toBeVisible();
  expect(errors).toEqual([]);
});

test('public health endpoint returns a structured status', async ({ request }) => {
  const response = await request.get('/api/health');
  expect([200, 503]).toContain(response.status());
  const body = await response.json();
  expect(body).toEqual(expect.objectContaining({ status: expect.any(String), checks: expect.any(Object) }));
});

test('privacy page and favicon are reachable', async ({ page, request }) => {
  const privacy = await page.goto('/legal/privacidade');
  expect(privacy?.status()).toBeLessThan(500);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  const favicon = await request.get('/favicon.ico');
  expect(favicon.status()).toBe(200);
  expect((await favicon.body()).byteLength).toBeGreaterThan(100);
});

for (const [locale, messages] of localeCases) {
  test(`honors the manual ${locale} locale across the root experience`, async ({ context, page }) => {
    await context.addCookies([
      { name: 'apex.locale', value: locale, url: 'http://127.0.0.1:3100' },
      { name: 'apex.locale.source', value: 'manual', url: 'http://127.0.0.1:3100' },
    ]);

    await page.goto('/login');

    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.getByText(messages.cookie_consent.title, { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: messages.cookie_consent.allow_analytics })).toBeVisible();
  });
}

test('login has no serious or critical accessibility violations', async ({ page }) => {
  await page.goto('/login');
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const blocking = results.violations.filter(
    (violation) => violation.impact === 'critical' || violation.impact === 'serious',
  );
  expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
});
