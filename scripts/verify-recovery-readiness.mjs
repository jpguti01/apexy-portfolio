import { access, readdir, readFile } from "node:fs/promises";

const requiredFiles = [
  "docs/operations/disaster-recovery.md",
  "supabase/migrations/20260630230000_api_rate_limits.sql",
  ".github/workflows/uptime.yml",
];

const failures = [];
for (const file of requiredFiles) {
  try {
    await access(file);
  } catch {
    failures.push(`missing ${file}`);
  }
}

const migrations = (await readdir("supabase/migrations")).filter((name) => name.endsWith(".sql"));
const duplicateVersions = migrations
  .map((name) => name.split("_")[0])
  .filter((version) => /^\d{14}$/.test(version))
  .filter((version, index, versions) => versions.indexOf(version) !== index);
if (duplicateVersions.length) failures.push(`duplicate migration versions: ${duplicateVersions.join(", ")}`);

const healthUrl = process.env.RECOVERY_HEALTH_URL;
if (healthUrl) {
  try {
    const response = await fetch(healthUrl, { signal: AbortSignal.timeout(12_000) });
    const body = await response.json();
    if (!response.ok || body.status !== "healthy" || !body.checks?.database) {
      failures.push(`health endpoint is degraded: ${JSON.stringify(body)}`);
    }
  } catch (error) {
    failures.push(`health endpoint failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

const runbook = await readFile("docs/operations/disaster-recovery.md", "utf8").catch(() => "");
for (const requiredSection of ["RPO", "RTO", "Restore drill", "Payment recovery", "Owner"]) {
  if (!runbook.includes(requiredSection)) failures.push(`runbook missing section: ${requiredSection}`);
}

if (failures.length) {
  console.error("Recovery readiness failed:\n" + failures.map((item) => `- ${item}`).join("\n"));
  process.exit(1);
}

console.log(`Recovery readiness passed (${migrations.length} migrations checked).`);
