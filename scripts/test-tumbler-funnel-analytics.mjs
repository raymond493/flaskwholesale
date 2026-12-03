import assert from "node:assert/strict";
import { trackTumblerFunnelEvent, trackTumblerRfqStartOnce } from "../coffee/lib/tumbler-funnel-analytics.js";

const calls = [];
const production = { location: { hostname: "www.flaskwholesale.com" }, gtag: (...args) => calls.push(args) };
const model = "280ml-380ml-double-wall-insulated-coffee-tumbler";
assert.equal(trackTumblerFunnelEvent("ask_about_product", { product_model: model, email: "private@example.com", phone: "+1 555 0100", name: "Private buyer", message: "Private request", artwork: "private-file.ai" }, production), true);
assert.deepEqual(calls[0], ["event", "ask_about_product", { product_model: model }]);

// This is the same persistent ref used across React renders, not a new tracker.
const started = { current: false };
assert.equal(trackTumblerRfqStartOnce(started, production), true);
assert.equal(trackTumblerRfqStartOnce(started, production), false);
assert.equal(trackTumblerRfqStartOnce(started, production), false);
assert.equal(calls.filter((call) => call[1] === "rfq_start").length, 1);

for (const stage of ["validation", "server", "network"]) {
  trackTumblerFunnelEvent("rfq_error", { stage, http_status: stage === "server" ? 400 : undefined, error: "private@example.com artwork.ai", referrer: "https://private.example" }, production);
}
assert.deepEqual(calls.at(-2), ["event", "rfq_error", { form_name: "quote", stage: "server", http_status: 400 }]);
assert.deepEqual(calls.at(-1), ["event", "rfq_error", { form_name: "quote", stage: "network" }]);
assert.ok(!JSON.stringify(calls).includes("private"));

for (const hostname of ["localhost", "127.0.0.1", "flaskwholesale-preview.vercel.app", "www.flaskwholesale.com.evil.example"]) {
  let previewCalls = 0;
  const preview = { location: { hostname }, gtag: () => { previewCalls += 1; } };
  for (const event of ["ask_about_product", "rfq_start", "rfq_error"]) assert.equal(trackTumblerFunnelEvent(event, { stage: "validation", product_model: model }, preview), false);
  assert.equal(previewCalls, 0);
}
assert.equal(trackTumblerFunnelEvent("rfq_error", {}, { location: { hostname: "flaskwholesale.com" } }), false);
assert.equal(trackTumblerFunnelEvent("rfq_error", {}, { location: { hostname: "flaskwholesale.com" }, gtag: () => { throw Error("Fake analytics failure"); } }), false);
assert.equal(trackTumblerFunnelEvent("unreviewed_event", {}, production), false);
trackTumblerFunnelEvent("ask_about_product", { product_model: "private@example.com" }, production);
assert.deepEqual(calls.at(-1)[2], {});
trackTumblerFunnelEvent("rfq_error", { stage: "private@example.com", http_status: 999 }, production);
assert.deepEqual(calls.at(-1)[2], { form_name: "quote" });
console.log("PASS funnel events: catalog-only Ask, first-edit once, validation/server/network labels, strict production hosts, preview/absent/broken GA no-op, PII excluded.");
