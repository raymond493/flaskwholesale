import assert from "node:assert/strict";
import { captureCurrentTumblerAttribution, captureTumblerAttribution, currentTumblerAttribution, formatTumblerAttribution, normalizeTumblerAttribution } from "../coffee/lib/inquiry-attribution.js";

const origin = "https://www.flaskwholesale.com";
const now = Date.now();
const stores = () => {
  const data = new Map();
  return { getItem: (key) => data.get(key) || null, setItem: (key, value) => data.set(key, value) };
};
const storage = stores();
captureTumblerAttribution(storage, origin + "/coffee-mug", "", now);
captureTumblerAttribution(storage, origin + "/coffee-mug?utm_source=instantly&utm_medium=email&utm_campaign=canada", "", now + 1000);
captureTumblerAttribution(storage, origin + "/coffee-mug/280ml-380ml-double-wall-insulated-coffee-tumbler", origin + "/coffee-mug", now + 2000);
let saved = currentTumblerAttribution(storage, origin + "/coffee-mug/quote", now + 3000);
assert.equal(saved.firstTumblerTouch.source, undefined);
assert.equal(saved.lastKnownTumblerTouch.source, "instantly");
assert.equal(saved.lastKnownTumblerTouch.campaign, "canada");
assert.equal(saved.lastKnownTumblerTouch.landingPage, origin + "/coffee-mug");
assert.ok(saved.lastTumblerTouch.landingPage.endsWith("coffee-tumbler"));
assert.ok(formatTumblerAttribution(saved).includes("Latest known tumbler source"));

captureTumblerAttribution(storage, origin + "/coffee-mug?utm_source=google&utm_medium=organic", "https://www.google.com/search?q=cups", now + 4000);
saved = currentTumblerAttribution(storage, origin + "/coffee-mug/quote", now + 5000);
assert.equal(saved.lastKnownTumblerTouch.source, "google");
assert.equal(saved.lastKnownTumblerTouch.referrerOrigin, "https://www.google.com");
assert.equal(currentTumblerAttribution(storage, origin + "/coffee-mug/quote", now + 91 * 86400000), undefined);

// Existing records without the added field recover only known data they retain.
const legacy = { firstTumblerTouch: saved.firstTumblerTouch, lastTumblerTouch: saved.lastKnownTumblerTouch, submittedFrom: saved.submittedFrom };
assert.equal(normalizeTumblerAttribution(legacy, origin, now + 5000).lastKnownTumblerTouch.source, "google");
const unsafe = normalizeTumblerAttribution({ ...legacy, lastKnownTumblerTouch: { ...saved.lastKnownTumblerTouch, landingPage: "https://evil.example/coffee-mug", source: "private@example.com" } }, origin, now + 5000);
assert.equal(unsafe.lastKnownTumblerTouch.landingPage, saved.lastKnownTumblerTouch.landingPage);

// Simulate one document with an external entry, then SPA navigation and repeated
// form mounts: the old document.referrer must not overwrite a newer UTM touch.
const browserStorage = stores();
globalThis.window = { location: { href: origin + "/coffee-mug" }, localStorage: browserStorage, performance: { getEntriesByType: () => [{ name: origin + "/coffee-mug" }] } };
globalThis.document = { referrer: "https://www.google.com/search?q=tumblers" };
captureCurrentTumblerAttribution();
window.location.href = origin + "/coffee-mug?utm_source=instantly&utm_medium=email";
const campaignCapture = captureCurrentTumblerAttribution();
assert.deepEqual(captureCurrentTumblerAttribution(), campaignCapture);
window.location.href = origin + "/coffee-mug/280ml-380ml-double-wall-insulated-coffee-tumbler";
captureCurrentTumblerAttribution();
captureCurrentTumblerAttribution();
saved = currentTumblerAttribution(browserStorage, origin + "/coffee-mug/quote");
assert.equal(saved.firstTumblerTouch.referrerOrigin, "https://www.google.com");
assert.equal(saved.lastKnownTumblerTouch.source, "instantly");
assert.equal(saved.lastKnownTumblerTouch.referrerOrigin, undefined);
assert.equal(saved.lastKnownTumblerTouch.landingPage, origin + "/coffee-mug");
window.location.href = origin + "/coffee-mug?utm_source=instantly&utm_medium=email";
const returnCapture = captureCurrentTumblerAttribution();
assert.equal(returnCapture.lastTumblerTouch.source, "instantly");
assert.equal(returnCapture.lastKnownTumblerTouch.source, "instantly");
window.location.href = origin + "/coffee-mug?utm_source=partner&utm_medium=referral";
assert.equal(captureCurrentTumblerAttribution().lastKnownTumblerTouch.source, "partner");

// A fresh document that entered on the homepage cannot claim a later internal
// coffee-page visit was itself a Google landing.
const anotherDocument = await import("../coffee/lib/inquiry-attribution.js?homepage-entry-fixture");
window.localStorage = stores();
window.performance.getEntriesByType = () => [{ name: origin + "/" }];
window.location.href = origin + "/coffee-mug";
const internalEntry = anotherDocument.captureCurrentTumblerAttribution();
assert.equal(internalEntry.firstTumblerTouch.landingPage, origin + "/");
assert.equal(internalEntry.firstTumblerTouch.referrerOrigin, "https://www.google.com");
assert.equal(internalEntry.lastKnownTumblerTouch.landingPage, origin + "/");
assert.equal(internalEntry.lastTumblerTouch.landingPage, origin + "/coffee-mug");
delete globalThis.window;
delete globalThis.document;
console.log("PASS attribution: direct → email → internal page preserves known source; consecutive mounts dedupe, A→B→A and same-path UTM changes captured, homepage entry not misattributed; legacy/90-day/sanitization retained. No network.");
