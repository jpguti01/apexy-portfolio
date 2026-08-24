import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DATA_DIR = join(ROOT, 'src/lib/changelog/data');
const OUT_FILE = join(ROOT, 'src/lib/changelog/_generated.ts');

async function main() {
  let files = [];
  try {
    files = (await readdir(DATA_DIR)).filter(f => f.endsWith('.md'));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    // pasta inexistente = sem entries (ok pra primeiro deploy)
  }

  const entries = await Promise.all(
    files.map(async (f) => {
      const raw = await readFile(join(DATA_DIR, f), 'utf-8');
      const { data, content } = matter(raw);
      if (!data.date || !data.title) {
        throw new Error(`Changelog entry ${f} faltando frontmatter date/title`);
      }
      const date = data.date instanceof Date
        ? data.date.toISOString().slice(0, 10)
        : String(data.date);
      return {
        slug: f.replace('.md', ''),
        date,
        title: String(data.title),
        icon: data.icon ? String(data.icon) : 'sparkles',
        category: data.category ? String(data.category) : undefined,
        audience: data.audience ? String(data.audience) : undefined,
        summary: data.summary ? String(data.summary) : undefined,
        impact: data.impact ? String(data.impact) : undefined,
        ctaLabel: data.ctaLabel ? String(data.ctaLabel) : undefined,
        ctaHref: data.ctaHref ? String(data.ctaHref) : undefined,
        featured: data.featured === true,
        priority: Number.isFinite(Number(data.priority)) ? Number(data.priority) : 0,
        translations: data.translations && typeof data.translations === 'object' ? data.translations : undefined,
        body: content.trim(),
      };
    })
  );

  entries.sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;
    const byPriority = (b.priority ?? 0) - (a.priority ?? 0);
    if (byPriority !== 0) return byPriority;
    return b.slug.localeCompare(a.slug);
  });

  await mkdir(dirname(OUT_FILE), { recursive: true });

  const out = `// AUTO-GENERATED — não edite à mão. Rode \`node scripts/build-changelog.mjs\`.\nimport type { ChangelogEntry } from './types';\n\nexport const CHANGELOG_ENTRIES: ChangelogEntry[] = ${JSON.stringify(entries, null, 2)};\n`;
  await writeFile(OUT_FILE, out, 'utf-8');
  console.log(`✓ Generated ${entries.length} changelog ${entries.length === 1 ? 'entry' : 'entries'}`);
}

main().catch(err => { console.error(err); process.exit(1); });
