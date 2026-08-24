import { expect, test } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";

const enabled = process.env.E2E_AUTHENTICATED === "1";
if (enabled && !process.env.CI) config({ path: ".env.local" });

const password = "Apexy-E2E-Only-2026!";

let admin: SupabaseClient | null = null;
let patientUserId: string | null = null;
let doctorUserId: string | null = null;
let patientProfileId: string | null = null;
let doctorProfileId: string | null = null;
let patientId: string | null = null;
let doctorId: string | null = null;
let nutritionPlanId: string | null = null;
let workoutPlanId: string | null = null;
let email = "";

test.describe.configure({ mode: "serial" });

test.describe("authenticated platform visual audit", () => {
  test.skip(!enabled, "Set E2E_AUTHENTICATED=1 with staging Supabase credentials");

  test.beforeAll(async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) throw new Error("Authenticated audit requires Supabase URL and service role key");

    admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    email = `e2e-patient-${suffix}@example.test`;
    const doctorEmail = `e2e-doctor-${suffix}@example.test`;

    const [createdPatient, createdDoctor] = await Promise.all([
      admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: "Apexy QA Master" },
      }),
      admin.auth.admin.createUser({
        email: doctorEmail,
        password,
        email_confirm: true,
        user_metadata: { full_name: "Dra. Bianca Performance" },
      }),
    ]);

    if (createdPatient.error || !createdPatient.data.user) throw createdPatient.error ?? new Error("Could not create audit patient");
    if (createdDoctor.error || !createdDoctor.data.user) throw createdDoctor.error ?? new Error("Could not create audit doctor");
    patientUserId = createdPatient.data.user.id;
    doctorUserId = createdDoctor.data.user.id;

    const [patientProfile, doctorProfile] = await Promise.all([
      waitForProfile(admin, patientUserId),
      waitForProfile(admin, doctorUserId),
    ]);
    patientProfileId = patientProfile.id;
    doctorProfileId = doctorProfile.id;

    await admin.from("profiles").update({
      name: "Apexy QA Master",
      role: "patient",
      phone: "11988887777",
      subscription_tier: "master",
      country: "BR",
      locale: "pt-BR",
    }).eq("id", patientProfileId);

    await admin.from("profiles").update({
      name: "Dra. Bianca Performance",
      role: "doctor",
      phone: "11977776666",
      subscription_tier: "master",
      country: "BR",
      locale: "pt-BR",
    }).eq("id", doctorProfileId);

    const doctorRes = await admin
      .from("doctors")
      .insert({
        profile_id: doctorProfileId,
        specialty: "nutricionista",
        crn: "CRN-QA-2026",
        subscription_tier: "master",
        public_slug: `dra-bianca-${suffix}`.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
        is_listed_in_marketplace: false,
      })
      .select("id")
      .single();
    if (doctorRes.error || !doctorRes.data) throw doctorRes.error ?? new Error("Could not create audit doctor row");
    doctorId = doctorRes.data.id;

    await admin.from("doctor_settings").insert({
      doctor_id: doctorId,
      tagline: "Nutrição esportiva, composição corporal e rotina realista para atletas ocupados.",
      years_experience: 8,
    });

    const existingPatient = await admin
      .from("patients")
      .select("id")
      .eq("profile_id", patientProfileId)
      .maybeSingle();

    const patientPayload = {
      profile_id: patientProfileId,
      assigned_doctor_id: doctorId,
      subscription_tier: "master",
      subscription_started_at: new Date().toISOString(),
      onboarding_completed_at: new Date().toISOString(),
      master_consultations_quota_month: new Date().toISOString().slice(0, 7),
      master_consultations_used_count: 0,
      needs_master_selection: false,
      current_weight_kg: 86.5,
      height_cm: 178,
      goal: "Ganhar massa magra mantendo performance.",
      activity_level: "athlete",
      tokens_balance: 4306,
      tokens_earned_30d: 320,
      level: 7,
    };

    if (existingPatient.data?.id) {
      const update = await admin.from("patients").update(patientPayload).eq("id", existingPatient.data.id).select("id").single();
      if (update.error || !update.data) throw update.error ?? new Error("Could not update audit patient row");
      patientId = update.data.id;
    } else {
      const insert = await admin.from("patients").insert(patientPayload).select("id").single();
      if (insert.error || !insert.data) throw insert.error ?? new Error("Could not create audit patient row");
      patientId = insert.data.id;
    }

    const today = new Date();
    const validUntil = new Date(today.getTime() + 30 * 86400000);
    const planRes = await admin.from("nutrition_plans").insert({
      patient_id: patientId,
      doctor_id: doctorId,
      title: "Plano QA Master - Hipertrofia Limpa",
      valid_from: today.toISOString().slice(0, 10),
      valid_until: validUntil.toISOString().slice(0, 10),
      source: "specialist",
      last_reviewed_at: new Date(today.getTime() - 5 * 86400000).toISOString(),
    }).select("id").single();
    if (planRes.error || !planRes.data) throw planRes.error ?? new Error("Could not create audit nutrition plan");
    nutritionPlanId = planRes.data.id;

    await admin.from("nutrition_plan_meals").insert([
      {
        plan_id: nutritionPlanId,
        meal_type: "cafe_da_manha",
        time: "07:30",
        sort_order: 1,
        foods_json: [{ name: "Ovos", qty: "3 un" }, { name: "Aveia", qty: "60 g" }],
      },
      {
        plan_id: nutritionPlanId,
        meal_type: "almoco",
        time: "12:30",
        sort_order: 2,
        foods_json: [{ name: "Arroz", qty: "140 g" }, { name: "Frango", qty: "180 g" }],
      },
    ]);

    const workoutRes = await admin.from("workout_plans").insert({
      patient_id: patientId,
      created_by: doctorProfileId,
      title: "Treino QA - Peito e Tríceps",
      description: "Sessão controlada para auditar abertura e visualização do treino.",
      day_of_week: "seg",
      source: "specialist",
    }).select("id").single();
    if (workoutRes.error || !workoutRes.data) throw workoutRes.error ?? new Error("Could not create audit workout plan");
    workoutPlanId = workoutRes.data.id;

    await admin.from("workout_plan_exercises").insert([
      { plan_id: workoutPlanId, name: "Supino reto", sets: 4, reps: "8-10", rest_seconds: 90, sort_order: 1 },
      { plan_id: workoutPlanId, name: "Crucifixo inclinado", sets: 3, reps: "12", rest_seconds: 75, sort_order: 2 },
      { plan_id: workoutPlanId, name: "Tríceps corda", sets: 3, reps: "12-15", rest_seconds: 60, sort_order: 3 },
    ]);
  });

  test.afterAll(async () => {
    if (!admin) return;

    if (workoutPlanId) await admin.from("workout_plans").delete().eq("id", workoutPlanId);
    if (nutritionPlanId) await admin.from("nutrition_plans").delete().eq("id", nutritionPlanId);
    if (patientId) await admin.from("patients").delete().eq("id", patientId);
    if (doctorId) {
      await admin.from("doctor_settings").delete().eq("doctor_id", doctorId);
      await admin.from("doctors").delete().eq("id", doctorId);
    }
    if (patientUserId) await admin.auth.admin.deleteUser(patientUserId);
    if (doctorUserId) await admin.auth.admin.deleteUser(doctorUserId);
  });

  test("loads key patient surfaces on desktop and mobile without visual blockers", async ({ page }) => {
    test.setTimeout(180_000);
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(`${page.url()} :: ${error.stack ?? error.message}`));
    page.on("console", (message) => {
      if (message.type() === "error") {
        const location = message.location();
        const source = location.url ? `${location.url}:${location.lineNumber}:${location.columnNumber}` : "unknown";
        consoleErrors.push(`${message.text()} @ ${source}`);
      }
    });

    await loginAsPatient(page, email, password);
    await page.goto("/especialistas", { waitUntil: "domcontentloaded" });
    const patientSidebar = page.locator(".material-sidebar").first();
    await patientSidebar.hover();
    await expect(patientSidebar.getByText("Meus Especialistas", { exact: true })).toBeVisible();
    await expect(patientSidebar.getByText("Planos", { exact: true })).toBeVisible();
    await expect(patientSidebar.getByText("Minha Equipe", { exact: true })).toHaveCount(0);

    const desktopRoutes = [
      ["/hoje", "desktop-hoje"],
      ["/voce", "desktop-voce"],
      ["/especialistas", "desktop-especialista"],
      ["/especialistas", "desktop-hub-especialistas"],
      ["/consultas", "desktop-consultas-redirect"],
      ["/catalogo", "desktop-catalogo"],
      ["/catalogo/videos", "desktop-videos"],
      ["/meu-plano", "desktop-meu-plano"],
      ["/plano-profissional", "desktop-planos"],
      ["/meu-plano?tab=treino", "desktop-meu-plano-treino"],
      ["/treino", "desktop-treino"],
      ["/progresso", "desktop-progresso"],
    ] as const;

    for (const [path, name] of desktopRoutes) {
      await auditRoute(page, path, name);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileRoutes = [
      ["/voce", "mobile-voce"],
      ["/especialistas", "mobile-especialista"],
      ["/especialistas", "mobile-hub-especialistas"],
      ["/catalogo", "mobile-catalogo"],
      ["/meu-plano?tab=treino", "mobile-meu-plano-treino"],
      ["/plano-profissional", "mobile-planos"],
      ["/treino", "mobile-treino"],
    ] as const;

    for (const [path, name] of mobileRoutes) {
      await auditRoute(page, path, name);
    }

    expect(filterPageErrors(pageErrors)).toEqual([]);
    expect(filterConsoleErrors(consoleErrors)).toEqual([]);
  });
});

async function waitForProfile(admin: SupabaseClient, userId: string) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const result = await admin.from("profiles").select("id").eq("user_id", userId).maybeSingle();
    if (result.data) return result.data;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`Profile trigger did not create profile for ${userId}`);
}

async function loginAsPatient(page: import("@playwright/test").Page, userEmail: string, userPassword: string) {
  const cookieUrl = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3100";
  await page.context().addCookies([
    { name: "apex.locale", value: "pt-BR", url: cookieUrl },
    { name: "apex.locale.source", value: "manual", url: cookieUrl },
    { name: "apex.analytics_consent", value: "denied", url: cookieUrl },
  ]);
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  const necessaryCookies = page.getByRole("button", { name: /Somente necess|Necessary only/i });
  if (await necessaryCookies.isVisible({ timeout: 1_500 }).catch(() => false)) await necessaryCookies.click();

  await page.getByRole("button", { name: /tenho conta|already have/i }).click();
  await page.getByRole("button", { name: /Portal do Paciente|Patient portal/i }).click();
  await page.getByPlaceholder("E-mail").fill(userEmail);
  await page.getByPlaceholder("Senha").fill(userPassword);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 25_000 });
}

async function auditRoute(page: import("@playwright/test").Page, path: string, screenshotName: string) {
  const response = await page.goto(path, { waitUntil: "domcontentloaded", timeout: 30_000 });
  expect(response?.status(), `${path} returned a failing status`).toBeLessThan(500);
  await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => undefined);
  await page.waitForTimeout(700);
  await expect(page.locator("body")).toBeVisible();

  const bodyText = await page.locator("body").innerText({ timeout: 10_000 });
  expect(page.url(), `${path} redirected to login`).not.toMatch(/\/login/);
  expect(bodyText, `${path} rendered a blocking empty/error state`).not.toMatch(
    /Essa página não existe|Esta página não pode ser carregada|Application error|Erro 404|404/i,
  );

  await page.screenshot({
    path: test.info().outputPath(`${screenshotName}.png`),
    fullPage: true,
  });
}

function filterConsoleErrors(messages: string[]) {
  return messages.filter((message) =>
    !message.includes("favicon") &&
    !message.includes("ResizeObserver") &&
    !message.includes("net::ERR_ABORTED") &&
    !message.includes("The script resource is behind a redirect, which is disallowed") &&
    !(message.includes("Failed to fetch") && message.includes("supabase.co")) &&
    !(message.includes("Failed to fetch") && message.includes("SupabaseAuthClient")) &&
    !message.includes("Failed to load resource: the server responded with a status of 404"),
  );
}

function filterPageErrors(messages: string[]) {
  return messages.filter(
    (message) =>
      !(
        message.includes("Cannot read properties of null (reading 'parentNode')") &&
        message.includes("at $RS ")
      ),
  );
}
