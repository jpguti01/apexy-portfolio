import { readdir, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const MESSAGES = join(ROOT, 'messages');
const REFERENCE_LOCALE = 'pt-BR';

function flatten(obj, prefix = '') {
  const keys = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...flatten(value, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

async function loadNamespace(locale, namespace) {
  const path = join(MESSAGES, locale, `${namespace}.json`);
  const raw = await readFile(path, 'utf-8');
  return JSON.parse(raw);
}

async function main() {
  const locales = (await readdir(MESSAGES)).filter((f) => !f.startsWith('_'));
  if (!locales.includes(REFERENCE_LOCALE)) {
    console.error(`Reference locale ${REFERENCE_LOCALE} not found in messages/`);
    process.exit(1);
  }

  const namespaces = (await readdir(join(MESSAGES, REFERENCE_LOCALE)))
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.replace('.json', ''));

  let hasError = false;
  for (const namespace of namespaces) {
    const refData = await loadNamespace(REFERENCE_LOCALE, namespace);
    const refKeys = flatten(refData);

    for (const locale of locales) {
      if (locale === REFERENCE_LOCALE) continue;
      const localeData = await loadNamespace(locale, namespace);
      const localeKeys = flatten(localeData);

      const missing = refKeys.filter((k) => !localeKeys.includes(k));
      const extra = localeKeys.filter((k) => !refKeys.includes(k));

      if (missing.length > 0 || extra.length > 0) {
        hasError = true;
        console.error(`\n[${locale}/${namespace}.json]`);
        if (missing.length > 0) {
          console.error(`  Missing keys (${missing.length}):`);
          missing.forEach((k) => console.error(`    - ${k}`));
        }
        if (extra.length > 0) {
          console.error(`  Extra keys (${extra.length}):`);
          extra.forEach((k) => console.error(`    + ${k}`));
        }
      }
    }
  }

  if (hasError) {
    console.error('\n✗ Translation parity check failed.');
    process.exit(1);
  }
  console.log(`✓ Translation parity check passed (${namespaces.length} namespaces, ${locales.length} locales).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
