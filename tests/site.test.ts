import test from "node:test";
import assert from "node:assert/strict";
import { publicFaqs, publicSiteUrl, publicStructuredData } from "../src/lib/site";

test("public metadata URLs are canonical origins, never credentials or invented domains", () => {
  assert.equal(publicSiteUrl("https://ledger.example/path?secret=no")?.href, "https://ledger.example/");
  for (const value of ["", "bad", "javascript:alert(1)", "postgresql://db.example/ledger", "https://user:password@ledger.example"]) assert.equal(publicSiteUrl(value), null);
});
test("answer structured data matches the visible FAQs and has no fabricated ratings", () => {
  const graph = publicStructuredData()["@graph"];
  const faq = graph.find(item => item["@type"] === "FAQPage");
  assert.deepEqual(faq?.mainEntity?.map(item => [item.name, item.acceptedAnswer.text]), publicFaqs.map(item => [item.question, item.answer]));
  assert.ok(publicFaqs.length >= 5);
  assert.equal(JSON.stringify(graph).includes("aggregateRating"), false);
});
