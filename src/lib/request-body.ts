export class BodyError extends Error {
  constructor(message: string, public readonly status: 400 | 413 | 415) { super(message); }
}

/** Bound bytes while streaming; Content-Length is an untrusted hint, not the limit. */
export async function readJsonBody(request: Request, maxBytes: number): Promise<unknown> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new BodyError("Send JSON with Content-Type: application/json.", 415);
  }
  const advertised = Number(request.headers.get("content-length"));
  if (Number.isFinite(advertised) && advertised > maxBytes) throw new BodyError("Request too large.", 413);
  if (!request.body) throw new BodyError("Invalid JSON body.", 400);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) { await reader.cancel(); throw new BodyError("Request too large.", 413); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
  catch { throw new BodyError("Invalid JSON body.", 400); }
}
