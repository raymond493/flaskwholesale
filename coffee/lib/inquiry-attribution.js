export const tumblerAttributionStorageKey = "flaskwholesale-tumbler-attribution-v1";
const retentionMs = 90 * 24 * 60 * 60 * 1000;
const campaignFields = ["source", "medium", "campaign", "content", "term"];
const knownSource = (touch) => Boolean(touch?.referrerOrigin || campaignFields.some((key) => touch?.[key]));
const record = (value) => value && typeof value === "object" && !Array.isArray(value) ? value : undefined;
// Legacy storage/field names remain readable. Capture website entries as well,
// so homepage campaign sources survive an SPA move into either catalog.
const tumblerPath = (path) => path.startsWith("/") && !/^\/(?:api|_next)(?:\/|$)/.test(path);

function safePage(value, origin) {
  if (typeof value !== "string" || value.length > 2000) return undefined;
  try {
    const url = new URL(value, origin);
    if (url.origin !== origin || url.username || url.password || !tumblerPath(url.pathname) || /@|%40|[\r\n]/i.test(url.pathname)) return undefined;
    return url.origin + url.pathname;
  } catch { return undefined; }
}

function safeReferrer(value, origin) {
  if (typeof value !== "string" || value.length > 2000) return undefined;
  try {
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) && url.origin !== origin && !url.username && !url.password ? url.origin : undefined;
  } catch { return undefined; }
}

function safeCampaign(value) {
  if (typeof value !== "string" || value.length > 160) return undefined;
  const clean = value.trim();
  return clean && !/@|%40|[\u0000-\u001f\u007f<>]|https?:\/\//i.test(clean) ? clean : undefined;
}

function normalizeTouch(value, origin, now) {
  const raw = record(value);
  if (!raw) return undefined;
  const capturedAt = typeof raw.capturedAt === "string" ? Date.parse(raw.capturedAt) : NaN;
  const landingPage = safePage(raw.landingPage, origin);
  if (!landingPage || !Number.isFinite(capturedAt) || capturedAt < now - retentionMs || capturedAt > now + 300000) return undefined;
  const touch = { capturedAt: new Date(capturedAt).toISOString(), landingPage };
  const referrer = safeReferrer(raw.referrerOrigin, origin);
  if (referrer) touch.referrerOrigin = referrer;
  for (const key of campaignFields) {
    const campaign = safeCampaign(raw[key]);
    if (campaign) touch[key] = campaign;
  }
  return touch;
}

export function normalizeTumblerAttribution(value, origin, now = Date.now()) {
  const raw = record(value);
  if (!raw) return undefined;
  const first = normalizeTouch(raw.firstTumblerTouch, origin, now);
  const latest = normalizeTouch(raw.lastTumblerTouch, origin, now);
  const known = normalizeTouch(raw.lastKnownTumblerTouch, origin, now);
  const lastKnown = knownSource(known) ? known : knownSource(latest) ? latest : knownSource(first) ? first : undefined;
  const submittedFrom = safePage(raw.submittedFrom, origin);
  if ((!first && !latest && !lastKnown) || !submittedFrom) return undefined;
  return { firstTumblerTouch: first || latest || lastKnown, ...(latest ? { lastTumblerTouch: latest } : {}), ...(lastKnown ? { lastKnownTumblerTouch: lastKnown } : {}), submittedFrom };
}

export function captureTumblerAttribution(storage, href, referrer = "", now = Date.now()) {
  try {
    const url = new URL(href);
    const landingPage = safePage(href, url.origin);
    if (!landingPage) return undefined;
    const touch = { capturedAt: new Date(now).toISOString(), landingPage };
    const external = safeReferrer(referrer, url.origin);
    if (external) touch.referrerOrigin = external;
    for (const key of campaignFields) {
      const campaign = safeCampaign(url.searchParams.get(`utm_${key}`));
      if (campaign) touch[key] = campaign;
    }
    let stored;
    try { stored = JSON.parse(storage.getItem(tumblerAttributionStorageKey) || "null"); } catch {}
    const saved = normalizeTumblerAttribution(stored, url.origin, now);
    const lastKnown = knownSource(touch) ? touch : saved?.lastKnownTumblerTouch;
    const result = { firstTumblerTouch: saved?.firstTumblerTouch || touch, lastTumblerTouch: touch, ...(lastKnown ? { lastKnownTumblerTouch: lastKnown } : {}), submittedFrom: landingPage };
    storage.setItem(tumblerAttributionStorageKey, JSON.stringify(result));
    return result;
  } catch { return undefined; }
}

let capturedDocument = false;
let lastCaptureFingerprint = "";

export function captureCurrentTumblerAttribution() {
  if (typeof window === "undefined") return undefined;
  try {
    const url = new URL(window.location.href);
    const fingerprint = JSON.stringify([url.origin + url.pathname, ...campaignFields.map((key) => safeCampaign(url.searchParams.get(`utm_${key}`)) || "")]);
    if (fingerprint === lastCaptureFingerprint) {
      const current = currentTumblerAttribution(window.localStorage, url.href);
      if (current) return current;
    }
    // SPA navigation retains document.referrer. Only use it when the actual
    // document entry was a tumbler page, never a preceding homepage visit.
    const entryName = window.performance?.getEntriesByType?.("navigation")?.[0]?.name;
    const entry = entryName ? new URL(entryName, url.origin) : undefined;
    if (!capturedDocument && entry?.origin === url.origin && tumblerPath(entry.pathname)) {
      // Capture the document's actual entry, even when the first effect runs
      // after an SPA move. Do not call a later product page a search landing.
      const first = captureTumblerAttribution(window.localStorage, entry.href, document.referrer);
      if (first) capturedDocument = true;
    }
    const referrer = !capturedDocument ? document.referrer : "";
    const result = captureTumblerAttribution(window.localStorage, url.href, referrer);
    if (result) {
      capturedDocument = true;
      lastCaptureFingerprint = fingerprint;
    }
    return result;
  } catch { return undefined; }
}

export function currentTumblerAttribution(storage, href, now = Date.now()) {
  try {
    const url = new URL(href);
    const saved = JSON.parse(storage.getItem(tumblerAttributionStorageKey) || "null");
    return normalizeTumblerAttribution({ ...saved, submittedFrom: href }, url.origin, now);
  } catch { return undefined; }
}

export function formatTumblerAttribution(value) {
  if (!value) return "";
  const touch = (label, data) => data ? [label, `Page: ${data.landingPage}`, `Captured: ${data.capturedAt}`, data.referrerOrigin ? `Referrer origin: ${data.referrerOrigin}` : "", ...campaignFields.filter((key) => data[key]).map((key) => `UTM ${key}: ${data[key]}`)].filter(Boolean).join("\n") : "";
  return ["Website inquiry attribution (90-day window; legacy records may begin on a tumbler page)", touch("First recorded landing", value.firstTumblerTouch), touch("Latest known tumbler source / website source", value.lastKnownTumblerTouch), touch("Latest recorded visit", value.lastTumblerTouch), `Submitted from: ${value.submittedFrom}`].filter(Boolean).join("\n\n");
}
