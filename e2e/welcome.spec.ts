import { test, expect } from "@playwright/test";
import { demoData, emptyData, type FinanceData } from "../src/lib/finance";

test("signed-out visitors see welcome, never old local samples, on desktop and mobile", async ({ page }) => {
  await page.addInitScript(data => localStorage.setItem("ledger-demo-v1", JSON.stringify(data)), demoData());
  // Real auth GET: a visitor without a cookie must not need a database query.
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Your money. A space of its own." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Create account", exact: true })).toBeVisible();
  await expect(page.locator(".balance-card, .sidebar, .mobile-bottom-nav, .demo-banner")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("ledger-demo-v1"))).not.toBeNull();
  await page.screenshot({ path: "test-results/desktop-welcome.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Toggle dark mode", exact: true }).click();
  await page.screenshot({ path: "test-results/mobile-dark-welcome.png", fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("welcome buttons choose the right form, registration opens empty ledger, logout hides it", async ({ page }) => {
  let signedIn = false; let stored = emptyData("Jamie");
  const modes: string[] = [];
  await page.route("**/api/auth", async route => {
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON(); modes.push(body.mode);
      signedIn = true;
      await route.fulfill({ json: { ok: true } }); return;
    }
    if (route.request().method() === "DELETE") { signedIn = false; await route.fulfill({ json: { ok: true } }); return; }
    await route.fulfill({ json: { configured: true, user: signedIn ? { email: "jamie@example.test" } : null } });
  });
  await page.route("**/api/data", route => route.fulfill({ json: { data: stored, version: 0 } }));
  await page.goto("/");
  await page.getByRole("button", { name: "Sign in", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "Welcome back to Ledger" })).toBeVisible();
  await expect(page.getByLabel("Your name", { exact: true })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your money. Your own space." })).toBeVisible();
  await page.getByLabel("Your name", { exact: true }).fill("Jamie");
  await page.getByLabel("Email address", { exact: true }).fill("jamie@example.test");
  await page.getByLabel("Password", { exact: true }).fill("a-private-password-123");
  await page.getByRole("dialog").getByRole("button", { name: "Create my account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Looking good, Jamie." })).toBeVisible();
  await expect(page.locator(".balance-card .stat-value")).toHaveText("BDT 0.00");
  await expect(page.locator(".demo-banner")).toHaveCount(0);
  expect(modes).toEqual(["register"]);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Looking good, Jamie." })).toBeVisible();
  await page.getByRole("button", { name: "Open account settings", exact: true }).click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your money. A space of its own." })).toBeVisible();
  await expect(page.locator(".balance-card, .sidebar")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Your money. A space of its own." })).toBeVisible();
  // Logging in again retrieves the account ledger rather than constructing a demo.
  stored = { ...stored, settings: { ...stored.settings, name: "Jamie again" } } as FinanceData;
  await page.getByRole("button", { name: "Sign in", exact: true }).first().click();
  await page.getByLabel("Email address", { exact: true }).fill("jamie@example.test");
  await page.getByLabel("Password", { exact: true }).fill("a-private-password-123");
  await page.getByRole("dialog").getByRole("button", { name: "Sign in to Ledger", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Looking good, Jamie." })).toBeVisible();
  await expect(page.locator(".profile-button")).toContainText("Jamie again");
  expect(modes).toEqual(["register", "login"]);
});

test("failed sign-out retains the account and expired save returns to sign-in, never local saving", async ({ page }) => {
  let signedIn = true;
  await page.route("**/api/auth", route => {
    if (route.request().method() === "DELETE") return route.fulfill({ status: 503, json: { error: "Could not sign out. Please retry." } });
    return route.fulfill({ json: { configured: true, user: signedIn ? { email: "alex@example.test" } : null } });
  });
  await page.route("**/api/data", route => {
    if (route.request().method() === "POST") { signedIn = false; return route.fulfill({ status: 401, json: { error: "Sign in first." } }); }
    return route.fulfill({ json: { data: demoData(), version: 0 } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Open account settings", exact: true }).click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByText("Could not sign out. Please retry.", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Add transaction", exact: true }).click();
  await page.getByLabel("Amount (BDT)").fill("25");
  await page.getByLabel("Description", { exact: true }).fill("Session expired entry");
  await page.getByRole("button", { name: "Save transaction", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your money. A space of its own." })).toBeVisible();
  await expect(page.getByText("Your session ended. Sign in again to save changes.", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("ledger-demo-v1"))).toBeNull();
});

test("unconfigured deployment explains unavailable accounts without offering a local ledger", async ({ page }) => {
  await page.route("**/api/auth", route => route.fulfill({ json: { configured: false, user: null } }));
  await page.goto("/");
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Connect Neon to enable accounts" })).toBeVisible();
  await expect(page.getByRole("button", { name: /local demo/i })).toHaveCount(0);
  await page.getByRole("button", { name: "Back to welcome", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
