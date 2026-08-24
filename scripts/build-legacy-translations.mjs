import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import process from 'node:process';
import dotenv from 'dotenv';
import OpenAI from 'openai';
import ts from 'typescript';

dotenv.config({ path: '.env.local', quiet: true });

const ROOT = resolve('.');
const SOURCE_ROOTS = [join(ROOT, 'src', 'app'), join(ROOT, 'src', 'components')];
const LOCALES = ['pt-BR', 'en', 'es', 'fr', 'de', 'zh-CN'];
const TARGET_LOCALES = LOCALES.slice(1);
const OUTPUT_NAME = 'legacy.json';
const BATCH_SIZE = 36;
const GENERATE = process.argv.includes('--generate');

const PORTUGUESE_SIGNAL = /(?:[áàâãéêíóôõúüç]|\b(?:ainda|ações|adicionar|agenda|agora|ajuda|alimento|alterar|antes|apagar|atendimento|avaliação|buscar|cadastro|cancelar|carregar|clínica|cobrança|como|confirmar|consulta|conta|continuar|dados|depois|disponível|editar|enviar|erro|exercício|falha|fechar|histórico|hoje|idioma|médico|nenhum|nova|novo|paciente|pagamento|para|perfil|plano|próxima|remover|revisão|salvar|semana|senha|seu|sua|treino|você)\b)/i;
const TRANSLATABLE_ATTRIBUTES = new Set(['aria-label', 'placeholder', 'title']);

function normalizeCopy(value) {
  return value.replace(/\s+/g, ' ').trim();
}

function shouldTranslate(value) {
  const copy = normalizeCopy(value);
  return copy.length >= 3 && copy.length <= 700 && PORTUGUESE_SIGNAL.test(copy);
}

function copyId(source) {
  return `copy_${createHash('sha256').update(source).digest('hex').slice(0, 16)}`;
}

async function walk(directory, output = []) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!['api', '__tests__', 'dev'].includes(entry.name)) await walk(path, output);
    } else if (entry.name.endsWith('.tsx') && !entry.name.includes('.test.')) {
      output.push(path);
    }
  }
  return output;
}

async function extractCopy() {
  const copies = new Map();
  for (const sourceRoot of SOURCE_ROOTS) {
    for (const file of await walk(sourceRoot)) {
      const code = await readFile(file, 'utf8');
      const sourceFile = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const add = (value, node) => {
        const source = normalizeCopy(value);
        if (!shouldTranslate(source)) return;
        const position = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
        const location = `${relative(ROOT, file).replaceAll('\\', '/')}:${position.line + 1}`;
        const row = copies.get(source) ?? { source, locations: [] };
        if (row.locations.length < 5 && !row.locations.includes(location)) row.locations.push(location);
        copies.set(source, row);
      };

      const visit = (node) => {
        if (ts.isJsxText(node)) add(node.text, node);
        if (
          ts.isStringLiteral(node) &&
          ts.isJsxAttribute(node.parent) &&
          TRANSLATABLE_ATTRIBUTES.has(node.parent.name.getText(sourceFile))
        ) add(node.text, node);
        if (
          ts.isStringLiteral(node) &&
          ts.isJsxExpression(node.parent) &&
          ts.isJsxElement(node.parent.parent)
        ) add(node.text, node);
        ts.forEachChild(node, visit);
      };
      visit(sourceFile);
    }
  }
  return [...copies.values()].sort((a, b) => a.source.localeCompare(b.source, 'pt-BR'));
}

async function loadCatalog(locale) {
  const path = join(ROOT, 'messages', locale, OUTPUT_NAME);
  if (!existsSync(path)) return {};
  return JSON.parse(await readFile(path, 'utf8'));
}

function placeholders(value) {
  return [...value.matchAll(/\{[^{}]+\}|https?:\/\/\S+/g)]
    .map((match) => match[0])
    .sort();
}

function validateTranslation(source, translated, locale) {
  if (typeof translated !== 'string' || translated.trim().length === 0) {
    throw new Error(`Empty ${locale} translation for: ${source}`);
  }
  if (JSON.stringify(placeholders(source)) !== JSON.stringify(placeholders(translated))) {
    throw new Error(`Placeholder mismatch (${locale}) for: ${source}`);
  }
}

async function translateBatch(client, rows) {
  const payload = rows.map(({ id, source }) => ({ id, source }));
  const completion = await client.chat.completions.create({
    model: process.env.I18N_TRANSLATION_MODEL ?? 'gpt-4.1-mini',
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: [
          'Translate production UI copy for a medical, nutrition, and fitness SaaS.',
          'Translate Brazilian Portuguese into English, Spanish, French, German, and Simplified Chinese.',
          'Return only a JSON object keyed by each provided id.',
          'Each value must have exactly these keys: en, es, fr, de, zh-CN.',
          'Preserve placeholders, URLs, routes, symbols, numbers, units, and product names such as Apexy and Apex.',
          'Use concise, natural, professional healthcare terminology. Do not add explanations.',
        ].join(' '),
      },
      { role: 'user', content: JSON.stringify(payload) },
    ],
  });
  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error('Translation model returned no content.');
  return JSON.parse(content);
}

async function writeCatalog(locale, catalog) {
  await writeFile(
    join(ROOT, 'messages', locale, OUTPUT_NAME),
    `${JSON.stringify(catalog, null, 2)}\n`,
    'utf8',
  );
}

async function main() {
  const extracted = await extractCopy();
  const catalogs = Object.fromEntries(
    await Promise.all(LOCALES.map(async (locale) => [locale, await loadCatalog(locale)])),
  );
  const rows = extracted.map((row) => ({ ...row, id: copyId(row.source) }));
  const missing = rows.filter((row) =>
    TARGET_LOCALES.some((locale) => catalogs[locale][row.id]?.source !== row.source || !catalogs[locale][row.id]?.text),
  );

  if (!GENERATE) {
    if (missing.length > 0) {
      console.error(`Legacy translation coverage failed: ${missing.length} source strings are missing.`);
      for (const row of missing.slice(0, 20)) console.error(`- ${row.source} (${row.locations[0]})`);
      console.error('Run: npm run i18n:legacy:generate');
      process.exit(1);
    }
    console.log(`Legacy translation coverage passed (${rows.length} source strings, ${TARGET_LOCALES.length} target locales).`);
    return;
  }

  if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is required to generate translations.');
  const nextCatalogs = Object.fromEntries(LOCALES.map((locale) => [locale, {}]));
  for (const row of rows) {
    for (const locale of LOCALES) {
      nextCatalogs[locale][row.id] = {
        source: row.source,
        text: locale === 'pt-BR' ? row.source : catalogs[locale][row.id]?.text ?? '',
      };
    }
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  let completed = 0;
  for (let offset = 0; offset < missing.length; offset += BATCH_SIZE) {
    const batch = missing.slice(offset, offset + BATCH_SIZE);
    const translated = await translateBatch(client, batch);
    for (const row of batch) {
      const result = translated[row.id];
      if (!result) throw new Error(`Missing model output for ${row.id}`);
      for (const locale of TARGET_LOCALES) {
        validateTranslation(row.source, result[locale], locale);
        nextCatalogs[locale][row.id] = { source: row.source, text: result[locale].trim() };
      }
    }
    completed += batch.length;
    for (const locale of LOCALES) await writeCatalog(locale, nextCatalogs[locale]);
    console.log(`Translated ${completed}/${missing.length}`);
  }

  for (const locale of LOCALES) await writeCatalog(locale, nextCatalogs[locale]);
  console.log(`Generated legacy catalogs for ${rows.length} source strings.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
