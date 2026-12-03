import { productCode } from "./catalog.js";

const productionHosts = new Set(["www.flaskwholesale.com", "flaskwholesale.com"]);
const funnelEvents = new Set(["ask_about_product", "rfq_start", "rfq_error"]);

// Only fixed funnel labels and catalog identifiers may leave the form. Contact,
// message, artwork, attribution and free-text server errors are never forwarded.
export function trackTumblerFunnelEvent(name, input = {}, runtime = typeof window === "undefined" ? undefined : window) {
  if (!funnelEvents.has(name) || !productionHosts.has(runtime?.location?.hostname) || typeof runtime?.gtag !== "function") return false;
  const payload = {};
  if (name === "ask_about_product") {
    const model = input.product_model;
    const catalogCode = typeof model === "string" ? productCode(model) : undefined;
    if (typeof model === "string" && ((typeof catalogCode === "string" && /^CM-\d{2,3}$/.test(catalogCode)) || /^CM-\d{2,3}$/.test(model))) payload.product_model = model;
  } else {
    payload.form_name = "quote";
    if (name === "rfq_error") {
      if (["validation", "server", "network"].includes(input.stage)) payload.stage = input.stage;
      if (Number.isInteger(input.http_status) && input.http_status >= 100 && input.http_status <= 599) payload.http_status = input.http_status;
    }
  }
  try { runtime.gtag("event", name, payload); return true; } catch { return false; }
}

export function trackTumblerRfqStartOnce(started, runtime) {
  if (started.current) return false;
  started.current = true;
  return trackTumblerFunnelEvent("rfq_start", {}, runtime);
}
