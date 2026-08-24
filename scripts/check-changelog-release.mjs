import { execFileSync } from 'node:child_process';

const CHANGELOG_PREFIX = 'src/lib/changelog/data/';
const RELEVANT_PREFIXES = [
  'src/app/',
  'src/components/',
  'src/hooks/',
  'src/lib/',
];
const IGNORED_PREFIXES = [
  'src/lib/changelog/',
  'src/types/',
];
const IGNORED_SUFFIXES = [
  '.test.ts',
  '.test.tsx',
  '.spec.ts',
  '.spec.tsx',
];

function git(args) {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function collectWorkingTreeChanges() {
  return new Set([
    ...git(['diff', '--name-only', 'HEAD', '--']),
    ...git(['ls-files', '--others', '--exclude-standard']),
  ]);
}

function collectCommitChanges() {
  const base = process.env.CHECK_CHANGELOG_BASE || 'HEAD~1';
  return new Set(git(['diff', '--name-only', base, 'HEAD', '--']));
}

let changed = collectWorkingTreeChanges();

if (changed.size === 0 && (process.env.CI || process.env.VERCEL || process.env.CHECK_CHANGELOG_BASE)) {
  changed = collectCommitChanges();
}

changed = new Set([
  ...changed,
  ...git(['diff', '--name-only', 'HEAD', '--']),
  ...git(['ls-files', '--others', '--exclude-standard']),
]);

if (changed.size === 0) {
  process.exit(0);
}

const hasChangelogEntry = [...changed].some((file) => file.startsWith(CHANGELOG_PREFIX) && file.endsWith('.md'));
if (hasChangelogEntry) {
  process.exit(0);
}

const relevant = [...changed].filter((file) => {
  if (!RELEVANT_PREFIXES.some((prefix) => file.startsWith(prefix))) return false;
  if (IGNORED_PREFIXES.some((prefix) => file.startsWith(prefix))) return false;
  if (IGNORED_SUFFIXES.some((suffix) => file.endsWith(suffix))) return false;
  return true;
});

if (relevant.length === 0) {
  process.exit(0);
}

console.error('\n[Novidades] Mudancas relevantes sem release note.');
console.error(`Adicione um arquivo em ${CHANGELOG_PREFIX}YYYY-MM-DD-slug.md para que o usuario seja notificado.`);
console.error('Arquivos que acionaram a regra:');
for (const file of relevant.slice(0, 12)) console.error(`- ${file}`);
if (relevant.length > 12) console.error(`- ...mais ${relevant.length - 12}`);
console.error('');
process.exit(1);
