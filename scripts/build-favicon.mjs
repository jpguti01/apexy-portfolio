// Generates browser/favicon/search icons from the Apexy mark.
//
// Search engines and browser surfaces often place transparent favicons on a
// white or light system tile. We render the production icons on a dark Apexy
// tile so the mark reads like a finished brand asset in Google results,
// browser tabs, pinned shortcuts, and circular avatar crops.
//
// Run: node scripts/build-favicon.mjs

import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = process.cwd()
const SCRIPT = fileURLToPath(import.meta.url)
const SRC = path.join(ROOT, 'public/brand/apexy-icon-t.png')
const OUT = path.join(ROOT, 'src/app/favicon.ico')
const ICON_PNG = path.join(ROOT, 'src/app/icon.png')
const APPLE_ICON_PNG = path.join(ROOT, 'src/app/apple-icon.png')
const SEARCH_PREVIEW_ICON_PNG = path.join(ROOT, 'public/icons/search-preview-icon-512.png')
const SIZES = [16, 32, 48, 64, 128, 256]
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 }
const DARK_TILE = { r: 0, g: 0, b: 0, alpha: 1 }
const ICON_PADDING_RATIO = 0.14

function needsRebuild() {
  if (
    !fs.existsSync(OUT) ||
    !fs.existsSync(ICON_PNG) ||
    !fs.existsSync(APPLE_ICON_PNG) ||
    !fs.existsSync(SEARCH_PREVIEW_ICON_PNG)
  ) return true
  if (!fs.existsSync(SRC)) return false
  const srcM = fs.statSync(SRC).mtimeMs
  const scriptM = fs.statSync(SCRIPT).mtimeMs
  const outM = Math.min(
    fs.statSync(OUT).mtimeMs,
    fs.statSync(ICON_PNG).mtimeMs,
    fs.statSync(APPLE_ICON_PNG).mtimeMs,
    fs.statSync(SEARCH_PREVIEW_ICON_PNG).mtimeMs,
  )
  return srcM > outM || scriptM > outM
}

// Packs PNG entries into an ICO container. PNG entries are valid since Vista.
function buildIco(pngs) {
  const count = pngs.length
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // type 1 = icon
  header.writeUInt16LE(count, 4)

  const entries = Buffer.alloc(16 * count)
  let offset = 6 + 16 * count

  pngs.forEach((p, i) => {
    const e = i * 16
    entries.writeUInt8(p.size >= 256 ? 0 : p.size, e + 0) // width (0 = 256)
    entries.writeUInt8(p.size >= 256 ? 0 : p.size, e + 1) // height
    entries.writeUInt8(0, e + 2) // color count
    entries.writeUInt8(0, e + 3) // reserved
    entries.writeUInt16LE(1, e + 4) // color planes
    entries.writeUInt16LE(32, e + 6) // bits per pixel
    entries.writeUInt32LE(p.data.length, e + 8) // bytes in resource
    entries.writeUInt32LE(offset, e + 12) // offset
    offset += p.data.length
  })

  return Buffer.concat([header, entries, ...pngs.map((p) => p.data)])
}

async function renderIconPngBuffer(size, {
  background = DARK_TILE,
  paddingRatio = ICON_PADDING_RATIO,
} = {}) {
  const markSize = Math.round(size * (1 - paddingRatio * 2))
  const mark = await sharp(SRC)
    .resize(markSize, markSize, { fit: 'contain', background: TRANSPARENT })
    .ensureAlpha()
    .toColourspace('srgb')
    .png({ palette: false, compressionLevel: 9 })
    .toBuffer()

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background,
    },
  })
    .composite([{ input: mark, gravity: 'center' }])
    .toColourspace('srgb')
    .png({ palette: false, compressionLevel: 9 })
    .toBuffer()
}

async function writePng(out, size) {
  fs.writeFileSync(out, await renderIconPngBuffer(size))
}

async function writeSearchPreviewIcon() {
  fs.mkdirSync(path.dirname(SEARCH_PREVIEW_ICON_PNG), { recursive: true })
  fs.writeFileSync(
    SEARCH_PREVIEW_ICON_PNG,
    await renderIconPngBuffer(512, {
      background: DARK_TILE,
      paddingRatio: ICON_PADDING_RATIO,
    }),
  )
}

async function main() {
  if (!needsRebuild()) {
    console.log('[favicon] up to date - skip')
    return
  }
  if (!fs.existsSync(SRC)) {
    console.warn(`[favicon] source missing: ${SRC} - skip`)
    return
  }

  await writePng(ICON_PNG, 512)
  console.log(`[favicon] wrote ${ICON_PNG} (512x512)`)

  await writePng(APPLE_ICON_PNG, 512)
  console.log(`[favicon] wrote ${APPLE_ICON_PNG} (512x512)`)

  await writeSearchPreviewIcon()
  console.log(`[favicon] wrote ${SEARCH_PREVIEW_ICON_PNG} (512x512 dark SEO tile)`)

  const pngs = []
  for (const size of SIZES) {
    const data = await renderIconPngBuffer(size)
    pngs.push({ size, data })
  }

  fs.writeFileSync(OUT, buildIco(pngs))
  console.log(`[favicon] wrote ${OUT} (${SIZES.join('/')}px)`)
}

main().catch((err) => {
  console.error('[favicon] failed:', err)
  process.exit(1)
})
