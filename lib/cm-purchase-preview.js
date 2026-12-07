import "server-only";
import { readFile } from "node:fs/promises";
import { cache } from "react";
import { headers } from "next/headers";

// A reviewed field plan can be inspected locally before any published CMS write.
// Production never reads this file or calls request-scoped headers.
const previewPlan = cache(async () => {
  if (process.env.NODE_ENV !== "development" || process.env.VERCEL || !process.env.FLASK_CM_PURCHASE_PREVIEW_FILE) return null;
  const requestHeaders = await headers();
  let hostname;
  try { hostname = new URL(`http://${requestHeaders.get("host")}`).hostname; } catch { hostname = ""; }
  if (!["localhost", "127.0.0.1", "[::1]"].includes(hostname)) throw new Error("CM purchase preview requires a loopback host");
  const plan = JSON.parse(await readFile(process.env.FLASK_CM_PURCHASE_PREVIEW_FILE, "utf8"));
  if (plan.projectId !== "12npkiv4" || plan.dataset !== "production" || !Array.isArray(plan.changes)) throw new Error("Invalid CM purchase preview plan");
  return plan;
});

export async function applyCmPurchasePreview(document) {
  const plan = await previewPlan();
  if (!plan || !document) return document;
  const changes = plan.changes.filter(change => change.document_id === document._id);
  if (!changes.length) return document;
  if (changes.some(change => change.ifRevisionID !== document._rev)) throw new Error("CM purchase preview source revision changed");
  const result = structuredClone(document);
  for (const change of changes) {
    let target = result;
    for (const segment of change.segments.slice(0, -1)) {
      target = typeof segment === "object" ? target.find(item => item._key === segment._key) : (target[segment] ??= {});
      if (!target) throw new Error("CM purchase preview path is missing");
    }
    target[change.segments.at(-1)] = structuredClone(change.after);
  }
  return result;
}
