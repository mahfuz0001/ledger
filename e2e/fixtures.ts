import { test as base, expect } from "@playwright/test";
import { applyMutation, demoData, type Mutation } from "../src/lib/finance";

// Sample records are test-only. The shipped app has no demo/local-storage path.
export const test = base.extend({
  page: async ({ page }, runTest) => {
    let data = demoData(); let version = 0; let signedIn = true;
    await page.route("**/api/auth", async route => {
      if (route.request().method() === "DELETE") { signedIn = false; await route.fulfill({ json: { ok: true } }); return; }
      await route.fulfill({ json: { configured: true, user: signedIn ? { email: "alex@example.test" } : null } });
    });
    await page.route("**/api/data", async route => {
      if (!signedIn) { await route.fulfill({ status: 401, json: { error: "Sign in first." } }); return; }
      if (route.request().method() === "POST") {
        const body = route.request().postDataJSON() as { mutation: Mutation; version: number };
        if (body.version !== version) { await route.fulfill({ status: 409, json: { error: "Reload to get the latest changes." } }); return; }
        try { data = applyMutation(data, body.mutation); version++; }
        catch (e) { await route.fulfill({ status: 400, json: { error: e instanceof Error ? e.message : "Invalid entry." } }); return; }
      }
      await route.fulfill({ json: { data, version } });
    });
    await runTest(page);
  },
});
export { expect };
