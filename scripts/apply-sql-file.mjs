// Apply a raw .sql file to Supabase Postgres using service role connection.
// Usage: node scripts/apply-sql-file.mjs <path-to-sql-file>
import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";

const envPath = path.resolve(".env.local");
const env = Object.fromEntries(
  fs.readFileSync(envPath, "utf8").split(/\r?\n/).filter(Boolean).filter((l) => !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"(.*)"$/, "$1")];
    }),
);

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(2);
}

// Pooler URI format using service role JWT not supported — we need DB password.
// Fallback: use connection string from env if provided.
const connString = env.SUPABASE_DB_URL || env.POSTGRES_URL || env.DATABASE_URL || env.DIRECT_URL;
if (!connString) {
  console.error("Need SUPABASE_DB_URL or DATABASE_URL or POSTGRES_URL or DIRECT_URL in .env.local for direct SQL execution.");
  console.error("Hint: in Supabase dashboard → Project Settings → Database → Connection string (URI).");
  process.exit(3);
}

const filePath = process.argv[2];
if (!filePath) {
  console.error("Usage: node scripts/apply-sql-file.mjs <path-to-sql-file>");
  process.exit(1);
}

const sql = fs.readFileSync(filePath, "utf8");

// Pass connection params explicitly — pg's URL parser mishandles
// special chars in URL-encoded passwords (double-decoding).
const u = new URL(connString);
const client = new Client({
  user: u.username,
  password: decodeURIComponent(u.password),
  host: u.hostname,
  port: parseInt(u.port || "5432", 10),
  database: u.pathname.replace(/^\//, "") || "postgres",
  ssl: { rejectUnauthorized: false },
});

try {
  await client.connect();
  console.log(`[apply-sql] Connected. File size: ${sql.length} chars. Executing...`);
  const start = Date.now();
  const res = await client.query(sql);
  const dur = Date.now() - start;
  if (Array.isArray(res)) {
    console.log(`[apply-sql] OK — ${res.length} statements. ${dur}ms`);
  } else {
    console.log(`[apply-sql] OK — rowCount=${res.rowCount ?? "—"}. ${dur}ms`);
  }
} catch (err) {
  console.error("[apply-sql] FAILED:", err.message);
  if (err.position) console.error("  position:", err.position);
  if (err.where) console.error("  where:", err.where);
  process.exitCode = 4;
} finally {
  await client.end();
}
