import { expect, test } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";

const enabled = process.env.E2E_AUTHENTICATED === "1";
if (enabled && !process.env.CI) config({ path: ".env.local" });

const password = "Apexy-E2E-Only-2026!";
let admin: SupabaseClient | null = null;
let userId: string | null = null;
let doctorId: string | null = null;
let email = "";

test.describe("authenticated specialist journey", () => {
  test.skip(!enabled, "Set E2E_AUTHENTICATED=1 with staging Supabase credentials");

  test.beforeAll(async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) throw new Error("Authenticated E2E requires Supabase URL and service role key");

    admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    email = `e2e-specialist-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`;

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: "Apexy E2E Specialist" },
    });
    if (createError || !created.user) throw createError ?? new Error("Could not create E2E user");
    userId = created.user.id;

    let profile: { id: string } | null = null;
    for (let attempt = 0; attempt < 10 && !profile; attempt += 1) {
      const result = await admin.from("profiles").select("id").eq("user_id", userId).maybeSingle();
      profile = result.data;
      if (!profile) await new Promise((resolve) => setTimeout(resolve, 300));
    }
    if (!profile) throw new Error("Profile trigger did not create the E2E profile");

    const { error: profileError } = await admin
      .from("profiles")
      .update({ role: "doctor", name: "Apexy E2E Specialist" })
      .eq("id", profile.id);
    if (profileError) throw profileError;
    await admin.from("patients").delete().eq("profile_id", profile.id);

    const { data: doctor, error: doctorError } = await admin
      .from("doctors")
      .insert({ profile_id: profile.id, specialty: "medico", crn: "E2E-TEST" })
      .select("id")
      .single();
    if (doctorError || !doctor) throw doctorError ?? new Error("Could not create E2E doctor");
    doctorId = doctor.id;
  });

  test.afterAll(async () => {
    if (admin && doctorId) await admin.from("doctors").delete().eq("id", doctorId);
    if (admin && userId) await admin.auth.admin.deleteUser(userId);
  });

  test("signs in, opens protected pages, and preserves a manual locale", async ({ page, context }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });

    await context.addCookies([
      { name: "apex.locale", value: "pt-BR", url: "http://127.0.0.1:3100" },
      { name: "apex.locale.source", value: "manual", url: "http://127.0.0.1:3100" },
    ]);
    await page.goto("/login");
    const necessaryCookies = page.getByRole("button", { name: "Somente necessários" });
    if (await necessaryCookies.isVisible()) await necessaryCookies.click();
    const existingAccountButton = page.getByRole("button", { name: /Já tenho conta/ });
    try {
      await existingAccountButton.waitFor({ state: "visible", timeout: 10_000 });
    } catch {
      throw new Error(
        `Login carousel did not render. pageErrors=${JSON.stringify(pageErrors)} body=${JSON.stringify(
          (await page.locator("body").innerText()).slice(0, 1000),
        )}`,
      );
    }
    await existingAccountButton.click();
    await page.getByRole("button", { name: /Área do Especialista/ }).click();
    await page.getByPlaceholder("E-mail").fill(email);
    await page.getByPlaceholder("Senha").fill(password);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();

    await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 });
    const me = await page.request.get("/api/me");
    expect(me.status()).toBe(200);

    const dashboard = await page.goto("/dashboard");
    expect(dashboard?.status()).toBeLessThan(500);
    await expect(page.locator("body")).toBeVisible();

    await context.addCookies([
      { name: "apex.locale", value: "es", url: "http://127.0.0.1:3100" },
      { name: "apex.locale.source", value: "manual", url: "http://127.0.0.1:3100" },
    ]);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    expect(pageErrors).toEqual([]);
    expect(
      consoleErrors.filter(
        (message) => message.includes("MISSING_MESSAGE") || message.includes("hydrated but some attributes"),
      ),
    ).toEqual([]);
  });
});
