import test from "node:test";
import assert from "node:assert/strict";
import { BodyError, readJsonBody } from "../src/lib/request-body";

function request(body: string, headers: Record<string, string> = {}) {
  return new Request("https://ledger.test/api/data", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body });
}
test("bounded JSON reader accepts valid JSON and counts UTF-8 bytes without trusting Content-Length", async () => {
  assert.deepEqual(await readJsonBody(request('{"name":"Alex"}'), 32), { name: "Alex" });
  await assert.rejects(readJsonBody(request('"বাংলা"', { "Content-Length": "1" }), 10), (e: unknown) => e instanceof BodyError && e.status === 413);
  await assert.rejects(readJsonBody(request('"123456789"'), 5), (e: unknown) => e instanceof BodyError && e.status === 413);
});
test("bounded JSON reader rejects malformed, empty and wrong-content-type requests", async () => {
  await assert.rejects(readJsonBody(request("{"), 32), (e: unknown) => e instanceof BodyError && e.status === 400);
  await assert.rejects(readJsonBody(request(""), 32), (e: unknown) => e instanceof BodyError && e.status === 400);
  await assert.rejects(readJsonBody(request("{}", { "Content-Type": "text/plain" }), 32), (e: unknown) => e instanceof BodyError && e.status === 415);
});
test("streamed chunks are capped before reading the rest of the body", async () => {
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    start(controller) { controller.enqueue(new Uint8Array(10)); controller.enqueue(new Uint8Array(10)); },
    cancel() { cancelled = true; },
  });
  const req = new Request("https://ledger.test", { method: "POST", body, headers: { "Content-Type": "application/json" }, duplex: "half" } as RequestInit);
  await assert.rejects(readJsonBody(req, 15), (e: unknown) => e instanceof BodyError && e.status === 413);
  assert.equal(cancelled, true);
});
