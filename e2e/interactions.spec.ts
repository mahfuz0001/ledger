import { test, expect } from "./fixtures";

test("stat cards elevate on hover and chart details also work with keyboard focus", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Looking good, Alex." })).toBeVisible();
  const card = page.locator(".stat-card").first();
  await card.hover();
  await expect.poll(() => card.evaluate(el => getComputedStyle(el).transform)).not.toBe("none");
  const bin = page.locator(".chart-column").first();
  await bin.focus();
  await expect(bin.locator(".chart-tooltip")).toBeVisible();
  await expect(bin).toHaveAttribute("aria-label", /income.*expenses/i);
  await page.screenshot({ path: "test-results/desktop-stat-hover.png", fullPage: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await card.hover();
  await expect.poll(() => card.evaluate(el => getComputedStyle(el).transform)).toBe("none");
});
