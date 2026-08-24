import { existsSync, readFileSync } from "node:fs";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";

const args = new Set(process.argv.slice(2));
const strictEnv = args.has("--strict-env") || args.has("--production");
const production = args.has("--production");
const requireCleanGit = args.has("--require-clean-git");
const healthUrl =
  process.env.LAUNCH_HEALTH_URL ??
  process.env.RECOVERY_HEALTH_URL ??
  "http://127.0.0.1:3000/api/health";
const aiHealthUrl =
  process.env.LAUNCH_AI_HEALTH_URL ??
  "http://127.0.0.1:3000/api/health/ai";

const failures = [];
const warnings = [];
const notices = [];

function run(command, commandArgs, options = {}) {
  const isWindowsNpm = process.platform === "win32" && command === "npm";
  const executable = isWindowsNpm ? process.env.ComSpec || "cmd.exe" : command;
  const argsForSpawn = isWindowsNpm
    ? ["/d", "/s", "/c", ["npm", ...commandArgs].map(quoteCmdArg).join(" ")]
    : commandArgs;
  const result = spawnSync(executable, argsForSpawn, {
    cwd: process.cwd(),
    encoding: "utf8",
    ...options,
  });
  return {
    status: result.status ?? 1,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    error: result.error,
  };
}

function quoteCmdArg(value) {
  const arg = String(value);
  if (/^[A-Za-z0-9_./:=@+\-]+$/.test(arg)) return arg;
  return `"${arg.replace(/(["^&|<>%])/g, "^$1")}"`;
}

function pass(label) {
  console.log(`[ok] ${label}`);
}

function addFailure(message) {
  failures.push(message);
  console.error(`[fail] ${message}`);
}

function addWarning(message) {
  warnings.push(message);
  console.warn(`[warn] ${message}`);
}

function addInfo(message) {
  notices.push(message);
  console.log(`[info] ${message}`);
}

function parseEnvFile(file) {
  if (!existsSync(file)) return {};
  const env = {};
  const raw = readFileSync(file, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const index = trimmed.indexOf("=");
    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

function hasValue(env, key) {
  return typeof env[key] === "string" && env[key].trim().length > 0;
}

function requireEnv(env, keys, label) {
  const missing = keys.filter((key) => !hasValue(env, key));
  if (missing.length) {
    const message = `${label}: missing ${missing.join(", ")}`;
    if (strictEnv) addFailure(message);
    else addWarning(message);
    return false;
  }
  pass(`${label}: configured`);
  return true;
}

function requireAnyEnv(env, keys, label) {
  if (keys.some((key) => hasValue(env, key))) {
    pass(`${label}: configured`);
    return true;
  }
  const message = `${label}: missing one of ${keys.join(", ")}`;
  if (strictEnv) addFailure(message);
  else addWarning(message);
  return false;
}

function validateEnvironment() {
  const env = {
    ...process.env,
    ...parseEnvFile(".env.local"),
  };

  requireEnv(
    env,
    [
      "NEXT_PUBLIC_SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      "SUPABASE_SERVICE_ROLE_KEY",
    ],
    "Supabase core env",
  );
  requireAnyEnv(
    env,
    ["NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_APP_URL"],
    "Public app URL env",
  );
  requireAnyEnv(
    env,
    ["ANTHROPIC_API_KEY", "AI_GATEWAY_API_KEY"],
    "Apex AI provider env",
  );
  requireEnv(env, ["OPENAI_API_KEY"], "OpenAI env");
  requireEnv(
    env,
    ["CRON_SECRET", "APEX_CHECKPOINT_SECRET", "INVITATION_SECRET"],
    "Security automation env",
  );
  const hasLocalSentry =
    hasValue(env, "SENTRY_DSN") || hasValue(env, "NEXT_PUBLIC_SENTRY_DSN");
  if (hasLocalSentry) {
    pass("Sentry env: configured");
    if (hasValue(env, "SENTRY_DSN") !== hasValue(env, "NEXT_PUBLIC_SENTRY_DSN")) {
      const message = "Sentry should set both SENTRY_DSN and NEXT_PUBLIC_SENTRY_DSN for server and browser traces";
      if (strictEnv) addFailure(message);
      else addWarning(message);
    }
  } else if (hasValue(env, "CRON_SECRET")) {
    addInfo("Sentry env absent locally; will verify production via /api/health/sentry");
  } else {
    const message = "Sentry env: missing one of SENTRY_DSN, NEXT_PUBLIC_SENTRY_DSN";
    if (strictEnv) addFailure(message);
    else addWarning(message);
  }

  if (hasValue(env, "OBSERVABILITY_WEBHOOK_URL") || hasLocalSentry) {
    pass("Ops alert destination env: configured");
  } else if (hasValue(env, "CRON_SECRET")) {
    addInfo("Ops alert destination absent locally; will verify production Sentry route");
  } else {
    const message = "Ops alert destination env: missing one of OBSERVABILITY_WEBHOOK_URL, SENTRY_DSN, NEXT_PUBLIC_SENTRY_DSN";
    if (strictEnv) addFailure(message);
    else addWarning(message);
  }
  requireAnyEnv(
    env,
    ["UPTIME_CHECK_URL", "NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_APP_URL"],
    "Uptime target env",
  );
  requireEnv(
    env,
    ["ABACATEPAY_API_KEY", "ABACATEPAY_WEBHOOK_SECRET"],
    "Payment env",
  );
  requireEnv(env, ["INDEXNOW_KEY"], "IndexNow env");
  requireEnv(env, ["RESEND_API_KEY", "RESEND_WEBHOOK_SECRET"], "Email env");
  requireEnv(
    env,
    [
      "EVOLUTION_API_URL",
      "EVOLUTION_API_KEY",
      "EVOLUTION_INSTANCE_NAME",
      "EVOLUTION_WEBHOOK_SECRET",
      "WHATSAPP_WEBHOOK_SECRET",
    ],
    "WhatsApp env",
  );

  if (hasValue(env, "NEXT_PUBLIC_SUPABASE_URL")) {
    try {
      const url = new URL(env.NEXT_PUBLIC_SUPABASE_URL);
      if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) {
        addFailure("NEXT_PUBLIC_SUPABASE_URL must be an https://*.supabase.co URL");
      } else {
        pass("Supabase URL shape");
      }
    } catch {
      addFailure("NEXT_PUBLIC_SUPABASE_URL is not a valid URL");
    }
  }

  for (const key of ["NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_APP_URL"]) {
    if (!hasValue(env, key)) continue;
    try {
      const url = new URL(env[key]);
      if (production && /localhost|127\.0\.0\.1/i.test(url.hostname)) {
        addFailure(`${key} cannot point to localhost in production readiness`);
      }
    } catch {
      addFailure(`${key} is not a valid URL`);
    }
  }

  if (env.ENABLE_DEBUG_ROUTES === "true") {
    const message = "ENABLE_DEBUG_ROUTES=true must never be enabled for launch";
    if (production) addFailure(message);
    else addWarning(message);
  } else {
    pass("Debug routes disabled");
  }

  for (const [key, value] of Object.entries(env)) {
    if (!key.startsWith("NEXT_PUBLIC_") || !value) continue;
    if (/service_role|sk_(live|test)|whsec_|secret|api[_-]?key/i.test(value)) {
      addFailure(`${key} looks like it contains a private secret`);
    }
  }

  return env;
}

function validateGitSafety() {
  const trackedEnv = run("git", ["ls-files", ".env", ".env.local", ".env.production", ".env.development"]);
  if (trackedEnv.stdout.trim()) {
    addFailure(`tracked env secret files found: ${trackedEnv.stdout.trim().split(/\r?\n/).join(", ")}`);
  } else {
    pass("No tracked local env files");
  }

  const secretMatches = scanWorkingTreeForSecrets();
  if (secretMatches.length) {
    addFailure(`Potential committed secrets found: ${secretMatches.slice(0, 5).join("; ")}`);
  } else {
    pass("Tracked secret pattern scan");
  }

  if (requireCleanGit) {
    const status = run("git", ["status", "--short"]);
    if (status.stdout.trim()) {
      addFailure("Git worktree is not clean");
    } else {
      pass("Git worktree clean");
    }
  }
}

function scanWorkingTreeForSecrets() {
  const list = run("git", ["ls-files", "-co", "--exclude-standard"]);
  if (list.status !== 0) {
    addWarning("Unable to list tracked/unignored files for secret scan");
    return [];
  }
  const allowlist = [
    /\.env\.example$/i,
    /scripts[\\/]check-secrets\.sh$/i,
    /\.gitignore$/i,
    /\.test\.(ts|tsx|js|jsx)$/i,
    /\.spec\.(ts|tsx|js|jsx)$/i,
    /__tests__[\\/]/i,
    /__fixtures__[\\/]/i,
    /package-lock\.json$/i,
  ];
  const patterns = [
    /sk-ant-api[0-9A-Za-z_-]+/g,
    /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,}/g,
    /\$aact_[A-Za-z0-9_-]+/g,
    /whsec_[A-Za-z0-9_-]{20,}/g,
    /AIza[0-9A-Za-z_-]{35}/g,
    /sk_live_[0-9A-Za-z]+/g,
    /AKIA[0-9A-Z]{16}/g,
  ];
  const matches = [];
  for (const file of list.stdout.split(/\r?\n/).filter(Boolean)) {
    if (allowlist.some((pattern) => pattern.test(file))) continue;
    if (!existsSync(file)) continue;
    let content = "";
    try {
      content = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    for (const pattern of patterns) {
      pattern.lastIndex = 0;
      if (pattern.test(content)) {
        matches.push(`${file} (${pattern.source})`);
      }
    }
  }
  return matches;
}

function validateDependencyRanges() {
  const audit = run("npm", ["audit", "--audit-level=moderate"]);
  if (audit.status !== 0) {
    addFailure("npm audit found vulnerabilities at moderate level or above");
  } else {
    pass("npm audit moderate");
  }

  const outdated = run("npm", ["outdated", "--json", "--long"]);
  const raw = outdated.stdout.trim();
  if (!raw) {
    pass("Dependency ranges current");
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    addFailure("Unable to parse npm outdated JSON");
    return;
  }

  const outOfWanted = [];
  const manualMajors = [];
  for (const [name, meta] of Object.entries(parsed)) {
    if (meta.current !== meta.wanted) {
      outOfWanted.push(`${name} ${meta.current} -> ${meta.wanted}`);
    } else if (meta.latest && meta.latest !== meta.wanted) {
      manualMajors.push(`${name} ${meta.current} -> latest ${meta.latest}`);
    }
  }

  if (outOfWanted.length) {
    addFailure(`Dependencies outside package ranges: ${outOfWanted.join("; ")}`);
  } else {
    pass("Dependencies match package ranges");
  }
  if (manualMajors.length) {
    addInfo(`Manual compatibility upgrades tracked for a compatibility sprint: ${manualMajors.join("; ")}`);
  }
}

function validateCodeHealth() {
  const migrationCheck = run("node", ["scripts/check-migrations.mjs"]);
  if (migrationCheck.status !== 0) {
    addFailure(`Migration check failed: ${(migrationCheck.stderr || migrationCheck.stdout).trim()}`);
  } else {
    pass("Migration naming and conflicts");
  }

  const translationCheck = run("node", ["scripts/check-translations.mjs"]);
  if (translationCheck.status !== 0) {
    addFailure(`Translation parity failed: ${(translationCheck.stderr || translationCheck.stdout).trim()}`);
  } else {
    pass("Translation parity");
  }

  const recoveryCheck = run("node", ["scripts/verify-recovery-readiness.mjs"]);
  if (recoveryCheck.status !== 0) {
    addFailure(`Recovery readiness failed: ${(recoveryCheck.stderr || recoveryCheck.stdout).trim()}`);
  } else {
    pass("Recovery readiness");
  }
}

async function validateCronRoutes() {
  if (!existsSync("vercel.json")) {
    addWarning("vercel.json not found; cron routes not checked");
    return;
  }
  const config = JSON.parse(readFileSync("vercel.json", "utf8"));
  const crons = Array.isArray(config.crons) ? config.crons : [];
  const missing = [];
  for (const cron of crons) {
    const route = String(cron.path ?? "").replace(/^\/api\//, "");
    const routeFile = path.join("src", "app", "api", ...route.split("/"), "route.ts");
    if (!existsSync(routeFile)) missing.push(`${cron.path} -> ${routeFile}`);
  }
  if (missing.length) {
    addFailure(`Missing Vercel cron route files: ${missing.join("; ")}`);
  } else {
    pass(`Vercel cron routes (${crons.length})`);
  }

  const cronRoutes = await readdir(path.join("src", "app", "api", "cron"), { recursive: true });
  const routeFiles = cronRoutes.filter((file) => String(file).endsWith("route.ts"));
  if (routeFiles.length > crons.length) {
    addWarning(
      `There are ${routeFiles.length} cron route files but only ${crons.length} scheduled in vercel.json`,
    );
  }
}

function validateLaunchText() {
  const scan = run("rg", [
    "-n",
    "\\b(TODO|FIXME|HACK|XXX)\\b|em breve|coming soon|not implemented|não implementado",
    "src",
    "-S",
    "-g",
    "!**/*.test.*",
    "-g",
    "!**/__tests__/**",
  ]);
  if (scan.status === 0 && scan.stdout.trim()) {
    const lines = scan.stdout.trim().split(/\r?\n/);
    const preview = lines.slice(0, 12).join(" | ");
    addInfo(`Launch text scan found ${lines.length} tracked future-work markers: ${preview}`);
  } else {
    pass("Launch text scan");
  }
}

async function validateHealthEndpoint() {
  if (!healthUrl) {
    addWarning("No LAUNCH_HEALTH_URL/RECOVERY_HEALTH_URL set; skipping live health check");
    return;
  }
  try {
    const response = await fetch(healthUrl, { signal: AbortSignal.timeout(12_000) });
    const body = await response.json();
    if (!response.ok || body.status !== "healthy" || !body.checks?.database) {
      addFailure(`Live health degraded at ${healthUrl}`);
      return;
    }
    pass(`Live health endpoint (${body.release ?? "unknown release"})`);
  } catch (error) {
    addFailure(`Live health endpoint failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function validateAiHealthEndpoint() {
  if (!aiHealthUrl) {
    addWarning("No LAUNCH_AI_HEALTH_URL set; skipping live AI provider check");
    return;
  }
  const env = {
    ...process.env,
    ...parseEnvFile(".env.local"),
  };
  if (!hasValue(env, "CRON_SECRET")) {
    addWarning("CRON_SECRET missing locally; skipping protected live AI provider check");
    return;
  }
  try {
    const response = await fetch(aiHealthUrl, {
      signal: AbortSignal.timeout(20_000),
      headers: { Authorization: `Bearer ${env.CRON_SECRET}` },
    });
    const body = await response.json();
    if (!response.ok || body.ok !== true) {
      addFailure(`Live AI provider check failed at ${aiHealthUrl}: ${JSON.stringify(body)}`);
      return;
    }
    pass(`Live AI provider (${body.provider ?? "unknown"} / ${body.model ?? "unknown"})`);
  } catch (error) {
    addFailure(`Live AI provider check failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function sentryHealthUrl() {
  if (process.env.LAUNCH_SENTRY_HEALTH_URL) return process.env.LAUNCH_SENTRY_HEALTH_URL;
  try {
    return new URL("/api/health/sentry", healthUrl).toString();
  } catch {
    return "http://127.0.0.1:3000/api/health/sentry";
  }
}

async function validateLiveSentryEndpoint(env) {
  if (!hasValue(env, "CRON_SECRET")) {
    addWarning("CRON_SECRET missing locally; skipping protected live Sentry check");
    return;
  }

  try {
    const response = await fetch(sentryHealthUrl(), {
      signal: AbortSignal.timeout(12_000),
      headers: { Authorization: `Bearer ${env.CRON_SECRET}` },
    });
    const body = await response.json();
    if (!response.ok || body.ok !== true || body.configured !== true) {
      const message = `Live Sentry check failed at ${sentryHealthUrl()}: ${JSON.stringify(body)}`;
      if (strictEnv) addFailure(message);
      else addWarning(message);
      return;
    }
    pass(`Live Sentry endpoint (${body.release ?? "unknown release"})`);
  } catch (error) {
    const message = `Live Sentry check failed: ${error instanceof Error ? error.message : String(error)}`;
    if (strictEnv) addFailure(message);
    else addWarning(message);
  }
}

const env = validateEnvironment();
validateGitSafety();
validateDependencyRanges();
validateCodeHealth();
await validateCronRoutes();
validateLaunchText();
await validateHealthEndpoint();
await validateAiHealthEndpoint();
await validateLiveSentryEndpoint(env);

console.log("");
console.log(`Launch readiness summary: ${failures.length} failure(s), ${warnings.length} warning(s), ${notices.length} notice(s).`);
if (warnings.length) {
  console.log("Warnings need triage before a paid launch, but do not block this command.");
}
if (failures.length) process.exit(1);
