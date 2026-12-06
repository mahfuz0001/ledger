import { test, expect } from "./fixtures";

test("dashboard, transaction CRUD, savings, budgets, and CSV export", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Looking good, Alex." })).toBeVisible();
  await expect(page.locator(".demo-banner")).toHaveCount(0);
  await page.getByRole("button", { name: "Add transaction", exact: true }).click();
  await page.getByLabel("Amount (BDT)").fill("42.75");
  await page.getByLabel("Description", { exact: true }).fill("Browser test groceries");
  await page.getByRole("button", { name: "Save transaction", exact: true }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByRole("button", { name: "Transactions", exact: true }).first().click();
  await expect(page.getByText("Browser test groceries", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Edit Browser test groceries", exact: true }).click();
  await page.getByLabel("Amount (BDT)").fill("44.50");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.locator(".transaction-row").filter({ hasText: "Browser test groceries" }).locator(".transaction-amount")).toContainText("−BDT 44.50");
  await page.reload();
  await page.getByRole("button", { name: "Transactions", exact: true }).first().click();
  await expect(page.getByText("Browser test groceries", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Delete Browser test groceries", exact: true }).click();
  await page.getByRole("button", { name: "Remove entry", exact: true }).click();
  await expect(page.getByText("Browser test groceries", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Savings goals", exact: false }).first().click();
  await page.getByRole("button", { name: "New goal", exact: true }).click();
  await page.getByLabel("Goal name").fill("Test holiday"); await page.getByLabel("Target (BDT)").fill("1000");
  await page.getByRole("button", { name: /Target date/ }).click();
  await expect(page.locator(".calendar-popover")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Create goal", exact: true }).click();
  const goal = page.locator("article").filter({ has: page.getByRole("heading", { name: "Test holiday", exact: true }) });
  await goal.getByRole("button", { name: "Add contribution" }).click();
  await page.getByLabel("Amount (BDT)").fill("100"); await page.getByLabel("Description", { exact: true }).fill("Holiday deposit");
  await page.getByRole("button", { name: "Save transaction", exact: true }).click();
  await expect(goal.getByText("10% saved", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Budgets", exact: true }).first().click();
  await page.getByRole("button", { name: "New budget", exact: true }).click();
  await page.getByRole("dialog").getByRole("combobox", { name: "Category", exact: true }).selectOption("Health"); await page.getByLabel("Monthly limit (BDT)").fill("200");
  await page.getByRole("button", { name: "Save budget", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Health", exact: true })).toBeVisible();
  const download = page.waitForEvent("download"); await page.getByRole("button", { name: "Export CSV", exact: true }).click();
  expect((await download).suggestedFilename()).toMatch(/^ledger-\d{4}-\d{2}\.csv$/);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByLabel("Your name", { exact: true }).fill("Sam");
  await page.getByRole("button", { name: "Save preferences", exact: true }).click();
  await page.getByRole("button", { name: "Overview", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "Looking good, Sam." })).toBeVisible();
  expect(errors).toEqual([]);
});

test("mobile layout, dialog keyboard close, empty period, and PWA assets", async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto("/");
  await expect(page.getByRole("heading", { name: "Looking good, Alex." })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/mobile-overview.png", fullPage: true });
  await page.getByRole("button", { name: "Add transaction", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible(); await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("button", { name: "Transactions", exact: true }).click();
  await page.getByRole("button", { name: "Reporting month" }).click();
  await page.getByRole("combobox", { name: "Choose the Year" }).selectOption("2000");
  await page.getByRole("combobox", { name: "Choose the Month" }).selectOption("0");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Your story starts here" })).toBeVisible();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("button", { name: "A little help" }).click();
  await expect(page.getByRole("heading", { name: "A little help with your ledger" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Close navigation", exact: true }).last().click();
  const manifest = await request.get("/manifest.webmanifest"); expect(manifest.ok()).toBe(true);
  expect((await manifest.json()).display).toBe("standalone");
  expect((await request.get("/icons/icon-192.png")).ok()).toBe(true);
  expect((await request.get("/icons/icon-maskable-512.png")).ok()).toBe(true);
  expect((await request.get("/sw.js")).ok()).toBe(true);
  expect((await request.get("/offline.html")).ok()).toBe(true);
});

test("private APIs reject unauthenticated and cross-origin requests", async ({ request }) => {
  const response = await request.get("/api/data"); expect(response.status()).toBe(401);
  const write = await request.post("/api/data", { headers: { Origin: "https://untrusted.example" }, data: {} });
  expect(write.status()).toBe(403);
  const auth = await request.post("/api/auth", { headers: { Origin: "https://untrusted.example" }, data: {} });
  expect(auth.status()).toBe(403);
});

test("offline launch shows a public reconnect page, not cached finances", async ({ page, context }) => {
  await page.goto("/"); await expect(page.getByRole("heading", { name: "Looking good, Alex." })).toBeVisible();
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true); await page.reload();
  await expect(page.getByRole("button", { name: "Retry connection", exact: true })).toBeVisible();
  await expect(page.getByText("You’re offline.", { exact: false })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Looking good, Alex." })).toHaveCount(0);
  await context.setOffline(false);
});

test("desktop dashboard screenshot", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 }); await page.goto("/");
  await expect(page.getByRole("heading", { name: "Looking good, Alex." })).toBeVisible();
  await page.screenshot({ path: "test-results/desktop-overview.png", fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
