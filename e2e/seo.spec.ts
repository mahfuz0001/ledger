import { test, expect } from "@playwright/test";
import { publicFaqs } from "../src/lib/site";

test("public HTML contains readable content, FAQ schema and share metadata before JavaScript", async ({ request, browser }) => {
  const response = await request.get("/"); const html = await response.text();
  expect(html).toContain("Your money.");
  expect(html).toContain("Simple answers. A clearer start.");
  expect(html).toContain('application/ld+json');
  const schemaMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  expect(schemaMatch).not.toBeNull();
  const schema = JSON.parse(schemaMatch![1]);
  expect(schema["@graph"].find((item: { "@type": string }) => item["@type"] === "FAQPage").mainEntity).toHaveLength(publicFaqs.length);
  expect(html).not.toContain("Salary December");
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage(); await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your money.A space of its own.");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /Ledger/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  await page.locator("summary").filter({ hasText: "Does Ledger connect to my bank?" }).click();
  await expect(page.getByText("No. Ledger is a manual ledger.", { exact: false })).toBeVisible();
  await context.close();
  const robots = await request.get("/robots.txt"); expect(await robots.text()).toContain("Disallow: /api/");
  const sitemap = await request.get("/sitemap.xml"); expect(sitemap.ok()).toBe(true); expect(await sitemap.text()).not.toContain("/api/");
  expect((await request.get("/social-card.png")).headers()["content-type"]).toContain("image/png");
});

test("security headers protect APIs and prevent embedding without blocking the public page", async ({ request }) => {
  const page = await request.get("/");
  expect(page.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(page.headers()["content-security-policy"]).toContain("object-src 'none'");
  expect(page.headers()["strict-transport-security"]).toBe("max-age=31536000");
  expect(page.headers()["x-content-type-options"]).toBe("nosniff");
  const auth = await request.get("/api/auth");
  expect(auth.headers()["cache-control"]).toContain("no-store");
  expect(auth.headers()["x-robots-tag"]).toContain("noindex");
  expect((await request.get("/offline.html")).headers()["x-robots-tag"]).toContain("noindex");
});
