import { readFile } from "node:fs/promises";
export const outdoorPreviewEnabled = env => env.NODE_ENV === "development" && !env.VERCEL && Boolean(env.FLASK_OUTDOOR_PREVIEW_FILE);
export function localPreviewAllowed(env, hostname) {
  return env.NODE_ENV === "development" && !env.VERCEL && ["localhost", "127.0.0.1", "::1", "[::1]"].includes(hostname);
}
export async function readOutdoorPreview(env, hostname) {
  if (!env.FLASK_OUTDOOR_PREVIEW_FILE || !localPreviewAllowed(env, hostname)) return null;
  const payload = JSON.parse(await readFile(env.FLASK_OUTDOOR_PREVIEW_FILE, "utf8"));
  if (payload.schemaVersion !== 1 || !Array.isArray(payload.products) || payload.products.some(p => p._type !== "outdoorProduct" || !/^OB-\d{2}$/.test(p.modelCode || ""))) throw Error("Invalid local outdoor preview payload");
  return payload.products;
}
