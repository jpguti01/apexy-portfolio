// Extract TypeScript types from MCP tool result JSON file and write to src/types/database.ts as UTF-8.
import { readFileSync, writeFileSync } from 'node:fs';

const src = process.argv[2];
const dest = process.argv[3];
if (!src || !dest) {
  console.error('usage: node extract-types.mjs <src.json> <dest.ts>');
  process.exit(1);
}

const raw = readFileSync(src, 'utf8');
const parsed = JSON.parse(raw);
let text = '';
if (Array.isArray(parsed)) {
  for (const p of parsed) {
    let inner = p.text ?? '';
    // Some tool wrappers double-encode: text is JSON like {"types":"..."}.
    if (inner.startsWith('{')) {
      try {
        const obj = JSON.parse(inner);
        if (obj.types && typeof obj.types === 'string') {
          inner = obj.types;
        }
      } catch {}
    }
    text += inner;
  }
} else if (parsed && typeof parsed.types === 'string') {
  text = parsed.types;
} else {
  console.error('unexpected JSON shape');
  process.exit(1);
}
writeFileSync(dest, text, 'utf8');
console.log(`wrote ${text.length} chars to ${dest}`);
