import { existsSync, statSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCRIPT = fileURLToPath(import.meta.url);
const ROOT = join(__dirname, '..');
const SRC = join(ROOT, 'public/brand/apexy-icon-t.png');
const ICONS_OUT = join(ROOT, 'public/icons');
const SPLASH_OUT = join(ROOT, 'public/splash');
const SPLASH_TS = join(ROOT, 'src/lib/pwa/_splash-tags.ts');
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };
const ICON_BG = { r: 0, g: 0, b: 0, alpha: 1 };
const ICON_PADDING_RATIO = 0.14;

function shouldRegenerate() {
  const sentinel = join(ICONS_OUT, 'manifest-icon-512.maskable.png');
  if (!existsSync(sentinel)) return true;
  if (!existsSync(SPLASH_TS)) return true;
  const sentinelMtime = statSync(sentinel).mtimeMs;
  const sourceMtime = statSync(SRC).mtimeMs;
  const scriptMtime = statSync(SCRIPT).mtimeMs;
  return sourceMtime > sentinelMtime || scriptMtime > sentinelMtime;
}

function writeFallbackSplashTags() {
  mkdirSync(dirname(SPLASH_TS), { recursive: true });
  if (existsSync(SPLASH_TS)) return;
  const placeholder = `// AUTO-GENERATED placeholder - splash screens are omitted in the portfolio edition.
export type SplashTag = { media: string; href: string };
export const SPLASH_TAGS: SplashTag[] = [];
`;
  writeFileSync(SPLASH_TS, placeholder, 'utf-8');
}

function writeSplashTagsTs(tags) {
  mkdirSync(dirname(SPLASH_TS), { recursive: true });
  const out = `// AUTO-GENERATED - do not edit by hand. Run \`node scripts/build-pwa-assets.mjs\`.
export type SplashTag = { media: string; href: string };
export const SPLASH_TAGS: SplashTag[] = ${JSON.stringify(tags, null, 2)};
`;
  writeFileSync(SPLASH_TS, out, 'utf-8');
}

async function renderIconPngBuffer(size) {
  const markSize = Math.round(size * (1 - ICON_PADDING_RATIO * 2));
  const mark = await sharp(SRC)
    .resize(markSize, markSize, { fit: 'contain', background: TRANSPARENT })
    .ensureAlpha()
    .toColourspace('srgb')
    .png({ palette: false, compressionLevel: 9 })
    .toBuffer();

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: ICON_BG,
    },
  })
    .composite([{ input: mark, gravity: 'center' }])
    .toColourspace('srgb')
    .png({ palette: false, compressionLevel: 9 })
    .toBuffer();
}

async function writeDarkIcon(filename, size) {
  writeFileSync(join(ICONS_OUT, filename), await renderIconPngBuffer(size));
}

async function main() {
  writeFallbackSplashTags();

  if (!existsSync(SRC)) {
    console.error(`Source icon not found: ${SRC}`);
    process.exit(1);
  }

  if (!shouldRegenerate()) {
    console.log('PWA assets up-to-date - skip.');
    return;
  }

  console.log('Generating PWA icons + splash screens...');

  mkdirSync(ICONS_OUT, { recursive: true });
  mkdirSync(SPLASH_OUT, { recursive: true });

  await Promise.all([
    writeDarkIcon('apple-icon-180.png', 180),
    writeDarkIcon('manifest-icon-192.maskable.png', 192),
    writeDarkIcon('manifest-icon-512.maskable.png', 512),
  ]);

  writeSplashTagsTs([]);

  const iconCount = readdirSync(ICONS_OUT).filter((f) => f.endsWith('.png')).length;
  const splashCount = readdirSync(SPLASH_OUT).filter((f) => f.endsWith('.png')).length;
  console.log(`Generated ${iconCount} icons + ${splashCount} splash screens (0 splash tags)`);
}

main().catch((err) => {
  console.error('PWA assets build failed:', err.shortMessage || err.message || err);
  process.exit(1);
});
