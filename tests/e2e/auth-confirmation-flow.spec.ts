import { expect, test } from "@playwright/test";

test("keeps signup pending and enters automatically after email confirmation", async ({
  context,
  page,
}) => {
  const flowId = "e2e-confirmation-flow";
  const pendingKey = "apexy:pending-email-confirmation";
  let confirmed = false;

  await page.addInitScript(
    ({ key, flow }) => {
      if (window.location.pathname !== "/login" || sessionStorage.getItem(key)) return;
      sessionStorage.setItem(
        key,
        JSON.stringify({
          flowId: flow,
          next: "/",
          email: "pending@example.com",
          kind: "user",
          createdAt: Date.now(),
        }),
      );
    },
    { key: pendingKey, flow: flowId },
  );

  await page.route("**/api/me", async (route) => {
    await route.fulfill({
      status: confirmed ? 200 : 401,
      contentType: "application/json",
      body: confirmed
        ? JSON.stringify({ role: "patient", tier: "free" })
        : JSON.stringify({ error: "unauthorized" }),
    });
  });

  await page.goto("/login");
  await expect(page.getByText(/Aguardando confirmação|Waiting for confirmation/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Reenviar e-mail|Resend email/ })).toBeVisible();

  const automaticEntry = page.waitForRequest(
    (request) => request.isNavigationRequest() && new URL(request.url()).pathname === "/",
  );
  confirmed = true;
  const confirmationPage = await context.newPage();
  await confirmationPage.goto(
    `/auth/confirmed?next=%2F&flow=${encodeURIComponent(flowId)}`,
    { waitUntil: "domcontentloaded" },
  );

  await automaticEntry;
});
