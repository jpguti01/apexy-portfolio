import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const directory = path.resolve('supabase/migrations');
const files = (await readdir(directory)).filter((file) => file.endsWith('.sql')).sort();
const modernTimestamps = new Set();
const failures = [];

for (const file of files) {
  const modern = file.match(/^(\d{14})_[a-z0-9_]+\.sql$/i);
  const legacy = file.match(/^(\d{8})_\d{3}[a-z]?_[a-z0-9_]+\.sql$/i);
  if (!modern && !legacy) failures.push(`${file}: nome fora do padrão`);
  if (modern) {
    if (modernTimestamps.has(modern[1])) failures.push(`${file}: timestamp duplicado ${modern[1]}`);
    modernTimestamps.add(modern[1]);
  }
  if (legacy && legacy[1] > '20260629') {
    failures.push(`${file}: migrations novas devem usar timestamp UTC de 14 dígitos`);
  }

  const sql = await readFile(path.join(directory, file), 'utf8');
  if (!sql.trim()) failures.push(`${file}: arquivo vazio`);
  if (/^(<{7}|={7}|>{7})/m.test(sql)) failures.push(`${file}: marcador de conflito Git`);
}

if (failures.length > 0) {
  console.error(`Migration check failed:\n- ${failures.join('\n- ')}`);
  process.exit(1);
}

console.log(`Migration check passed (${files.length} files; ${modernTimestamps.size} modern timestamps).`);
