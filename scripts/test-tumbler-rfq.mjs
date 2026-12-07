import assert from "node:assert/strict";
import { captureTumblerAttribution, currentTumblerAttribution, normalizeTumblerAttribution, tumblerAttributionStorageKey } from "../coffee/lib/inquiry-attribution.js";
import { buildTumblerRfqSubmission, rfqRowFromSelection } from "../coffee/lib/rfq-selection.js";
import { buildRfqMessage } from "../coffee/lib/rfq-message.js";
import { createRfqHandler, prepareRfq } from "../coffee/lib/rfq-server.js";
import { validateRfq } from "../coffee/lib/rfq.js";

const catalog = [
  { id: "cm04", slug: "280ml-380ml-double-wall-insulated-coffee-tumbler", name: "Coffee Tumbler", variants: [{ name: "8oz (280ml)", size: "8oz (280ml)" }, { name: "12oz (380ml) – US$3.39", size: "12oz (380ml)" }] },
  { id: "cm03", slug: "12oz-stainless-steel-insulated-coffee-mug-with-handle", name: "Handled Mug", variants: [{ name: "12oz (355ml)", size: "12oz (355ml)" }] }
];
const form = { name: "Test Buyer", email: "buyer@example.com", country: "Canada", phone: "+1 416 555 0100", message: "Please quote mixed stock colours." };
const row = rfqRowFromSelection({ productSlug: catalog[0].slug, selectedOption: "12oz (380ml) – US$3.39", quantity: 50, color: "Blue" }, catalog);
assert.deepEqual(row, { product: "cm04", option: "12oz (380ml)", quantity: "50", color: "Blue" });
const oldDraft = rfqRowFromSelection({ productName: "Coffee Tumbler", selectedOption: "12oz (380ml) · Blue", quantity: 50 }, catalog);
assert.deepEqual(oldDraft, row);
const soleSize = rfqRowFromSelection({ productId: "cm03" }, catalog);
assert.equal(soleSize.option, "12oz (355ml)");
const selected = buildTumblerRfqSubmission(form, [row, { ...soleSize, quantity: "25" }], catalog);
assert.equal(selected.ok, true);
assert.equal(selected.submission.quantity, "75");
assert.equal(selected.submission.inquiryItems[0].selectedOption, "12oz (380ml) · Blue");
assert.equal(selected.submission.inquiryItems[1].selectedOption, "12oz (355ml)");
assert.equal(buildTumblerRfqSubmission(form, [{ ...row, quantity: "1.5" }], catalog).ok, false);
assert.equal(buildTumblerRfqSubmission(form, [{ ...row, quantity: "-1" }], catalog).ok, false);
assert.equal(buildTumblerRfqSubmission(form, [{ ...row, product: "retired" }], catalog).ok, false);
assert.equal(buildTumblerRfqSubmission(form, [{ product: "", quantity: "1" }], catalog).submission.generalInquiry, true);
assert.equal(validateRfq({ name: "Buyer", email: "buyer@example.com", country: "US" }).ok, true);

const store = new Map();
const storage = { getItem: (key) => store.get(key) || null, setItem: (key, value) => store.set(key, value) };
const now = Date.parse("2026-12-03T08:00:00Z");
const origin = "https://www.flaskwholesale.com";
assert.equal(captureTumblerAttribution(storage, origin + "/products?utm_source=general", "", now).firstTumblerTouch.landingPage, origin + "/products");
store.clear(); // The following case checks an independent coffee-page entry.
const first = captureTumblerAttribution(storage, origin + "/coffee-mug?currency=USD&utm_source=instantly&utm_medium=email&utm_campaign=canada&email=private@example.com&utm_content=private@example.com", "https://search.example.com/?secret=yes", now);
assert.equal(first.firstTumblerTouch.landingPage, origin + "/coffee-mug");
assert.equal(first.firstTumblerTouch.source, "instantly");
assert.equal(first.firstTumblerTouch.content, undefined);
assert.equal(first.firstTumblerTouch.referrerOrigin, "https://search.example.com");
captureTumblerAttribution(storage, origin + "/coffee-mug/" + catalog[0].slug + "?currency=CAD", origin + "/coffee-mug", now + 1000);
const attribution = currentTumblerAttribution(storage, origin + "/coffee-mug/quote?source=inquiry-list", now + 2000);
assert.equal(attribution.firstTumblerTouch.landingPage, origin + "/coffee-mug");
assert.ok(attribution.lastTumblerTouch.landingPage.endsWith(catalog[0].slug));
assert.equal(attribution.submittedFrom, origin + "/coffee-mug/quote");
assert.ok(!JSON.stringify(attribution).includes("private@example.com"));
assert.equal(currentTumblerAttribution(storage, origin + "/coffee-mug/quote", now + 91 * 86400000), undefined);
assert.equal(normalizeTumblerAttribution({ ...attribution, submittedFrom: "https://evil.example/coffee-mug" }, origin, now + 2000), undefined);
const forged = normalizeTumblerAttribution({ ...attribution, firstTumblerTouch: { ...attribution.firstTumblerTouch, landingPage: origin + "/products" } }, origin, now + 2000);
assert.equal(forged.firstTumblerTouch.landingPage, origin + "/products");
const externalFirst = normalizeTumblerAttribution({ ...attribution, firstTumblerTouch: { ...attribution.firstTumblerTouch, landingPage: "https://evil.example/products" } }, origin, now + 2000);
assert.ok(!externalFirst || externalFirst.firstTumblerTouch.landingPage.includes("/coffee-mug/"));
assert.ok(store.has(tumblerAttributionStorageKey));
const corruptStore = { getItem: () => "not valid JSON", setItem: () => {} };
assert.equal(captureTumblerAttribution(corruptStore, origin + "/coffee-mug", "", now).firstTumblerTouch.landingPage, origin + "/coffee-mug");

const submission = { ...selected.submission, tumblerAttribution: attribution, displayCurrency: "CAD", pageUrl: origin + "/coffee-mug/quote", submissionId: "c624be68-931b-4c10-bc52-11007bb8dfca" };
const whatsapp = buildRfqMessage(submission, catalog, { reference: "FW-TEST" });
assert.ok(whatsapp.text.includes("CM-04"));
assert.ok(whatsapp.text.includes("12oz (380ml) · Blue"));
assert.ok(whatsapp.text.includes("Quantity: 50"));
assert.ok(whatsapp.text.includes("Phone / WhatsApp: +1 416 555 0100"));
assert.ok(!whatsapp.text.includes("First recorded landing"));
assert.ok(!whatsapp.text.includes("UTM "));
assert.ok(!whatsapp.text.includes("Referrer origin:"));
assert.ok(!whatsapp.text.includes("Captured:"));
const prepared = prepareRfq(submission, catalog);
assert.equal(prepared.input.phone, form.phone);
// The fixture is historical, so server normalization uses a current-time version.
const currentAttribution = { firstTumblerTouch: { ...attribution.firstTumblerTouch, capturedAt: new Date().toISOString() }, lastTumblerTouch: { ...attribution.lastTumblerTouch, capturedAt: new Date().toISOString() }, submittedFrom: attribution.submittedFrom };
submission.tumblerAttribution = currentAttribution;
assert.throws(() => prepareRfq({ ...submission, phone: "+1\r\nInjected: yes" }, catalog));
const generic = prepareRfq({ name: "Generic Buyer", email: "generic@example.com", country: "US", generalInquiry: true, quantity: "50", productName: "Generic request" }, catalog);
assert.equal(generic.input.productName, "General drinkware inquiry");
assert.equal(generic.input.phone, undefined);
assert.equal(generic.input.tumblerAttribution, undefined);

const deliveries = [];
const post = createRfqHandler({ env: { RESEND_API_KEY: "mock-only", RFQ_FROM_EMAIL: "test@example.com", RFQ_NOTIFY_EMAIL: "inbox@example.com" }, loadCatalog: async () => catalog, send: async (url, options) => { deliveries.push({ url, options, payload: JSON.parse(options.body) }); return Response.json({ id: "mock-message" }); } });
const request = () => new Request(origin + "/api/rfq", { method: "POST", headers: { "content-type": "application/json", origin }, body: JSON.stringify(submission) });
const response = await post(request());
assert.equal(response.status, 200);
const receipt = await response.json();
assert.equal(receipt.reference, "FW-" + submission.submissionId.toUpperCase());
assert.equal(receipt.modelSummary, "CM-04, CM-03");
assert.ok(deliveries[0].payload.text.includes("First recorded landing"));
assert.ok(deliveries[0].payload.html.includes("First recorded landing"));
assert.ok(deliveries[0].payload.html.includes("Phone / WhatsApp"));
assert.ok(!deliveries[0].payload.html.includes("private@example.com"));
await post(request());
assert.equal(deliveries[0].options.headers["Idempotency-Key"], deliveries[1].options.headers["Idempotency-Key"]);
assert.equal(deliveries[0].payload.reply_to, form.email);
console.log("PASS: current row selections, colour/sole-size draft hydration, phone, general inquiry compatibility, scoped/expiring attribution, mock email and stable retry reference/idempotency. No real email or WhatsApp sent.");
