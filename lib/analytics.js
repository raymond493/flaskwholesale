import { currentTumblerAttribution } from "../coffee/lib/inquiry-attribution.js";

const hosts = new Set(["flaskwholesale.com", "www.flaskwholesale.com"]);
export const productionAnalyticsHost = (runtime) => hosts.has(runtime?.location?.hostname);
const campaignKeys = ["source", "medium", "campaign", "content", "term"];
const sensitive = (value) => /@|%40|[\r\n]|\b(?:email|phone|password|message)\s*[:=]/i.test(value) || /\d{7,}/.test(value.replace(/[\s()+.-]/g, ""));
const cleanCampaign = (value) => typeof value === "string" && value.length <= 100 && /^[\w .-]+$/.test(value) && !sensitive(value) ? value : undefined;
const safeText = value => typeof value === "string" && value.length <= 200 && !sensitive(value) ? value : undefined;
export function analyticsPage(value) {
  try {
    const url = new URL(value);
    if (!hosts.has(url.hostname) || sensitive(decodeURIComponent(url.pathname)) || /\/(?:email|phone|name|message)\//i.test(url.pathname)) return undefined;
    const query = new URLSearchParams();
    for (const key of campaignKeys) { const v = cleanCampaign(url.searchParams.get(`utm_${key}`)); if (v) query.set(`utm_${key}`, v); }
    const currency = url.searchParams.get("currency");
    if (/^(USD|AUD|EUR|GBP|CAD|NZD)$/.test(currency || "")) query.set("currency", currency);
    return url.origin + url.pathname + (query.size ? `?${query}` : "");
  } catch { return undefined; }
}
export function analyticsReferrer(value) {
  try { const url = new URL(value); if (!/^https?:$/.test(url.protocol) || url.username || url.password) return ""; return hosts.has(url.hostname) ? analyticsPage(url.origin + url.pathname) || url.origin : url.origin; } catch { return ""; }
}
export function analyticsContext(runtime = typeof window === "undefined" ? undefined : window) {
  const page = analyticsPage(runtime?.location?.href);
  if (!page) return {};
  const result = { page_location: page, page_path: new URL(page).pathname, page_referrer: analyticsReferrer(runtime.__flaskAnalyticsPage?.referrer ?? runtime.document?.referrer) };
  try {
    const source = currentTumblerAttribution(runtime.localStorage, runtime.location.href)?.lastKnownTumblerTouch;
    if (source) {
      for (const key of campaignKeys) { const value = cleanCampaign(source[key]); if (value) result[`source_${key}`] = value; }
      const landing = analyticsPage(source.landingPage); if (landing) result.source_landing_page = landing;
      const referrer = analyticsReferrer(source.referrerOrigin); if (referrer) result.source_referrer_origin = referrer;
    }
  } catch {}
  return result;
}
export function trackAnalyticsEvent(name, payload = {}, runtime = typeof window === "undefined" ? undefined : window) {
  if (!productionAnalyticsHost(runtime) || typeof runtime.gtag !== "function") return false;
  const safe = {};
  const context = analyticsContext(runtime);
  if (!context.page_location) return false;
  if (name === "page_view") {
    const title = safeText(payload.page_title); if (title) safe.page_title = title;
    if (/^(?:CM|OB)-\d{2,3}$/.test(payload.product_model || "")) safe.product_model = payload.product_model;
  } else if (name === "view_item") {
    safe.items = (Array.isArray(payload.items) ? payload.items : []).filter(item => item && /^(?:CM|OB)-\d{2,3}$/.test(item.item_id || "")).map(item => ({ item_id: item.item_id, ...(safeText(item.item_name) ? { item_name: item.item_name } : {}), item_category: ["Coffee Mug", "Outdoor Drinkware"].includes(item.item_category) ? item.item_category : "Drinkware" }));
  } else if (name === "whatsapp_click") safe.method = "whatsapp";
  else if (name === "generate_lead") Object.assign(safe, leadAnalyticsPayload({ reference: payload.inquiry_reference, models: payload.product_models, currency: payload.currency, category: payload.product_category }));
  else return false;
  try { runtime.gtag("event", name, { ...context, ...safe }); return true; } catch { return false; }
}
export function leadAnalyticsPayload({ reference, models, currency, category = "drinkware" } = {}) {
  return { method: "inquiry_form", ...( /^FW-[0-9A-F-]{36}$/i.test(reference || "") ? { inquiry_reference: reference } : {}), ...( /^(?:CM|OB)-\d{2,3}(?:, (?:CM|OB)-\d{2,3})*$/.test(models || "") ? { product_models: models } : {}), ...(/^[A-Z]{3}$/.test(currency || "") ? { currency } : {}), product_category: ["tumblers", "outdoor", "drinkware"].includes(category) ? category : "drinkware" };
}
