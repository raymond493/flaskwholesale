import { appendFile } from "node:fs/promises";
import { localPreviewAllowed, outdoorPreviewEnabled } from "./outdoor-preview.mjs";
export function localRfqPreview(request, env = process.env) {
  try { return outdoorPreviewEnabled(env) && localPreviewAllowed(env, new URL(request.url).hostname) && localPreviewAllowed(env, new URL(`http://${request.headers.get("host") || new URL(request.url).host}`).hostname); } catch { return false; }
}
export function mockRfqDelivery(env = process.env) {
  return async function receive(_url, options) {
    if (env.FLASK_LOCAL_RECEIPTS_FILE) await appendFile(env.FLASK_LOCAL_RECEIPTS_FILE, JSON.stringify({ mock: true, receivedAt: new Date().toISOString(), payload: JSON.parse(options.body) }) + "\n");
    return Response.json({ id: "local-preview-receipt" });
  };
}
export const mockRfqEnv = { RESEND_API_KEY: "local-mock-not-a-credential", RFQ_FROM_EMAIL: "preview@invalid.example", RFQ_NOTIFY_EMAIL: "receiver@invalid.example" };
