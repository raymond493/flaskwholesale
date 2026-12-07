import assert from "node:assert/strict";
import { buildTumblerRfqSubmission, remainingInquiryItems, rfqRowFromSelection } from "../coffee/lib/rfq-selection.js";
import { rfqAttemptAfterResponse, rfqAttemptForSubmission } from "../coffee/lib/rfq-attempt.js";
import { buildRfqMessage } from "../coffee/lib/rfq-message.js";
import { createRfqHandler, prepareRfq } from "../coffee/lib/rfq-server.js";

const origin = "https://www.flaskwholesale.com";
const catalog = [
  { id: "cm04", slug: "280ml-380ml-double-wall-insulated-coffee-tumbler", name: "8oz / 12oz / 16oz Double-Wall Insulated Coffee Tumbler", variants: [{ name: "8oz (280ml)", size: "8oz (280ml)" }, { name: "12oz (380ml)", size: "12oz (380ml)" }] },
  { id: "cm03", slug: "12oz-stainless-steel-insulated-coffee-mug-with-handle", name: "12oz Stainless Steel Insulated Coffee Mug with Handle", variants: [{ name: "12oz (355ml)", size: "12oz (355ml)" }] }
];
const form = { name: "Fake Buyer", email: "fake@example.com", country: "Canada", message: "Test only" };
const row = rfqRowFromSelection({ productId: "cm04", selectedOption: "12oz (380ml)", quantity: 50, color: "Blue" }, catalog);
const request = (body) => new Request(origin + "/api/rfq", { method: "POST", headers: { "content-type": "application/json", origin }, body: JSON.stringify(body) });
const env = { RESEND_API_KEY: "mock-only", RFQ_FROM_EMAIL: "fake@example.com", RFQ_NOTIFY_EMAIL: "inbox@example.com" };
const firstId = "c624be68-931b-4c10-bc52-11007bb8dfca";
const secondId = "d624be68-931b-4c10-bc52-11007bb8dfcb";

// Every row is retained, but a redundant top-level name cannot exceed the API's
// 500-character input limit long before its documented 40-line limit.
const forty = buildTumblerRfqSubmission(form, Array.from({ length: 40 }, () => ({ ...row })), catalog);
assert.equal(forty.ok, true);
assert.equal(forty.submission.inquiryItems.length, 40);
assert.ok(forty.submission.productName.length < 500);
const fortyPrepared = prepareRfq(forty.submission, catalog);
assert.equal(fortyPrepared.input.inquiryItems.length, 40);
assert.ok(fortyPrepared.input.productName.length > 500);
assert.equal(buildTumblerRfqSubmission(form, [row], catalog).submission.productName, catalog[0].name);
let fortySent;
const fortyHandler = createRfqHandler({ env, loadCatalog: async () => catalog, send: async (_url, options) => { fortySent = JSON.parse(options.body); return Response.json({ id: "mock-forty" }); } });
const fortyResponse = await fortyHandler(request({ ...forty.submission, submissionId: firstId }));
assert.equal(fortyResponse.status, 200);
assert.equal((fortySent.text.match(/Product: CM-04/g) || []).length, 40);

// A definite client validation rejection is not an uncertain send. Correcting
// the field creates a fresh request and sends the corrected value.
const one = buildTumblerRfqSubmission(form, [row], catalog).submission;
const validArtwork = { name: "test.png", content: "AAAA" };
let confirmedSends = 0;
let correctedPayload;
const rejectingHandler = createRfqHandler({ env, loadCatalog: async () => catalog, send: async (_url, options) => { confirmedSends += 1; correctedPayload = JSON.parse(options.body); return Response.json({ id: "mock-corrected" }); } });
let attempt = rfqAttemptForSubmission(null, { ...one, artwork: { ...validArtwork, name: "test.gif" }, message: "Before correction" }, () => firstId);
const rejected = await rejectingHandler(request(attempt));
const rejectionBody = await rejected.json();
assert.equal(rejected.status, 400);
assert.equal(confirmedSends, 0);
attempt = rfqAttemptAfterResponse(attempt, rejected.status, rejectionBody);
assert.equal(attempt, null);
attempt = rfqAttemptForSubmission(attempt, { ...one, artwork: validArtwork, message: "After correction" }, () => secondId);
assert.equal(attempt.submissionId, secondId);
const corrected = await rejectingHandler(request(attempt));
assert.equal(corrected.status, 200);
assert.equal(confirmedSends, 1);
assert.ok(correctedPayload.text.includes("After correction"));
assert.ok(!correctedPayload.text.includes("Before correction"));
assert.equal(correctedPayload.attachments[0].filename, "test.png");

// 5xx or a missing network response retain the exact body and request identity.
const pending = rfqAttemptForSubmission(null, one, () => firstId);
let fakeCount = 0;
const retryOptions = [];
const uncertainHandler = createRfqHandler({ env, loadCatalog: async () => catalog, send: async (_url, options) => { retryOptions.push(options); return ++fakeCount === 1 ? Response.json({ error: "mock unavailable" }, { status: 503 }) : Response.json({ id: "mock-retry" }); } });
const uncertainResponse = await uncertainHandler(request(pending));
assert.equal(uncertainResponse.status, 502);
const uncertain = rfqAttemptAfterResponse(pending, uncertainResponse.status, await uncertainResponse.json());
assert.equal(uncertain, pending);
const editedAfterUncertain = { ...one, message: "Must not silently replace pending body" };
const retry = rfqAttemptForSubmission(uncertain, editedAfterUncertain, () => secondId);
assert.equal(retry, pending);
assert.equal((await uncertainHandler(request(retry))).status, 200);
assert.equal(retryOptions[0].body, retryOptions[1].body);
assert.equal(retryOptions[0].headers["Idempotency-Key"], retryOptions[1].headers["Idempotency-Key"]);
assert.equal(rfqAttemptAfterResponse(pending, undefined, undefined), pending);
assert.equal(rfqAttemptForSubmission(pending, editedAfterUncertain, () => secondId), pending);
assert.equal(rfqAttemptAfterResponse(pending, 400, { ok: true }), pending);

// Ask C has no cart provenance, so it cannot delete the pre-existing A/B list.
const cart = [
  { id: "cart-a", productSlug: catalog[0].slug, productName: catalog[0].name, selectedOption: "12oz (380ml) · Blue", quantity: 50 },
  { id: "cart-b", productSlug: catalog[1].slug, productName: catalog[1].name, selectedOption: "12oz (355ml)", quantity: 25 }
];
const ask = rfqRowFromSelection({ productSlug: catalog[0].slug, selectedOption: "8oz (280ml)", color: "Green", quantity: 100 }, catalog);
const askItems = buildTumblerRfqSubmission(form, [ask], catalog).submission.inquiryItems;
assert.equal(askItems[0].sourceItem, undefined);
assert.deepEqual(remainingInquiryItems(cart, askItems), cart);
const draftRows = cart.map((item) => rfqRowFromSelection(item, catalog));
const submittedDraft = buildTumblerRfqSubmission(form, draftRows, catalog).submission.inquiryItems;
assert.equal(submittedDraft[0].sourceItem.id, "cart-a");
assert.deepEqual(remainingInquiryItems(cart, submittedDraft), []);
assert.deepEqual(remainingInquiryItems(cart, submittedDraft.slice(0, 1)), [cart[1]]);
const cartWithNewUnits = [{ ...cart[0], quantity: 70 }, cart[1]];
assert.equal(remainingInquiryItems(cartWithNewUnits, submittedDraft.slice(0, 1))[0].quantity, 20);
const partial = buildTumblerRfqSubmission(form, [{ ...draftRows[0], quantity: "25" }], catalog).submission.inquiryItems;
assert.equal(remainingInquiryItems(cartWithNewUnits, partial)[0].quantity, 45);
const duplicated = buildTumblerRfqSubmission(form, [draftRows[0], draftRows[0]], catalog).submission.inquiryItems;
assert.equal(remainingInquiryItems(cartWithNewUnits, duplicated)[0].quantity, 20);
const changedSize = buildTumblerRfqSubmission(form, [{ ...draftRows[0], option: "8oz (280ml)" }], catalog).submission.inquiryItems;
assert.equal(changedSize[0].sourceItem, undefined);
assert.deepEqual(remainingInquiryItems(cart, changedSize), cart);

// Behavioural attribution belongs to the internal email only, never a wa.me URL.
const attribution = { firstTumblerTouch: { capturedAt: new Date().toISOString(), landingPage: origin + "/coffee-mug", source: "private-campaign", referrerOrigin: "https://search.example" }, submittedFrom: origin + "/coffee-mug/quote" };
const waMessage = buildRfqMessage({ ...one, tumblerAttribution: attribution }, catalog, { reference: "FW-TEST" });
for (const internal of ["First recorded", "First tumbler", "private-campaign", "Referrer origin", "Captured:", "Submitted from:", "UTM"]) assert.ok(!waMessage.text.includes(internal));
assert.ok(waMessage.text.includes("CM-04"));
assert.ok(waMessage.text.includes("12oz (380ml) · Blue"));
const internalMail = buildRfqMessage({ ...one, tumblerAttribution: attribution }, catalog, { reference: "FW-TEST", includeAttribution: true });
assert.ok(internalMail.text.includes("First recorded landing"));
assert.ok(internalMail.html.includes("private-campaign"));
console.log("PASS RFQ boundaries: 40 catalog lines, confirmed 400 correction/new UUID, 5xx/network immutable retry, Ask preserves unrelated cart, submitted-source quantity cleanup, internal-only attribution. Mock transport only.");
