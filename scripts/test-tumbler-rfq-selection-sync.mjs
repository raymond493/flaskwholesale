import assert from "node:assert/strict";
import { applyExplicitRfqSelection, editRfqSelection, initialRfqSelection, syncRfqConfiguration } from "../coffee/lib/rfq-form-selection.js";
import { buildTumblerRfqSubmission, remainingInquiryItems, tumblerSelectionSummary } from "../coffee/lib/rfq-selection.js";
import { rfqAttemptAfterResponse, rfqAttemptForSubmission } from "../coffee/lib/rfq-attempt.js";

const cm01 = { id: "cm01", slug: "12oz-stainless-steel-insulated-milk-mug-with-inner-scale", name: "Coffee Mug", colors: ["White"], variants: [{ name: "12oz (360ml)", size: "12oz (360ml)" }, { name: "16oz (500ml)", size: "16oz (500ml)" }] };
const cm04 = { id: "cm04", slug: "280ml-380ml-double-wall-insulated-coffee-tumbler", name: "Double-Wall Tumbler", colors: ["Navy", "Black"], variants: [{ name: "8oz (280ml)", size: "8oz (280ml)" }, { name: "12oz (380ml)", size: "12oz (380ml)" }, { name: "16oz (480ml)", size: "16oz (480ml)" }] };
const products = [cm01, cm04];
const draft = [{ id: "cart-cm01", productSlug: cm01.slug, productName: cm01.name, selectedOption: "12oz (360ml) · White", quantity: 1 }];
const live = { productId: cm04.id, productSlug: cm04.slug, productName: cm04.name, selectedOption: "16oz (480ml)", quantity: "120", color: "Black" };

// A stale global CM-01 list cannot override the explicit CM-04 detail page.
const detail = initialRfqSelection(cm04, products, { draftItems: draft });
assert.equal(detail.source, "auto");
assert.equal(detail.rows[0].product, cm04.id);
assert.equal(detail.rows[0].option, "8oz (280ml)");
assert.equal(detail.rows[0].quantity, "1");
assert.equal(detail.rows[0].color, "Navy");
assert.equal(detail.rows[0].sourceItem, undefined);

// Live snapshots are consumed whether they arrive before or after form mount;
// no Ask click/event is required, and equal snapshots bail out by identity.
const synced = syncRfqConfiguration(detail, live, cm04.slug, products);
assert.equal(synced.rows[0].option, "16oz (480ml)");
assert.equal(synced.rows[0].quantity, "120");
assert.equal(synced.rows[0].color, "Black");
assert.equal(syncRfqConfiguration(synced, { ...live }, cm04.slug, products), synced);
assert.deepEqual(syncRfqConfiguration(initialRfqSelection(cm04, products), live, cm04.slug, products), synced);

// The collection/general form is genuinely unselected, even with a saved list.
const general = initialRfqSelection(undefined, products, { draftItems: draft });
assert.equal(general.rows[0].product, "");
const generalSubmission = buildTumblerRfqSubmission({}, general.rows, products).submission;
assert.equal(generalSubmission.generalInquiry, true);
assert.deepEqual(tumblerSelectionSummary(generalSubmission.inquiryItems), []);
assert.equal(syncRfqConfiguration(general, live, undefined, products), general);

// Only the explicitly designated list form restores source item provenance.
const list = initialRfqSelection(undefined, products, { restoreDraft: true, draftItems: draft });
assert.equal(list.source, "cart");
assert.equal(list.rows[0].product, cm01.id);
assert.equal(list.rows[0].sourceItem.id, "cart-cm01");
assert.equal(syncRfqConfiguration(list, live, undefined, products), list);
assert.equal(syncRfqConfiguration(list, live, cm04.slug, products), list);

// Editing a row or adding another line is an explicit manual selection that
// cannot be replaced when the configurator changes later.
const manual = editRfqSelection(synced, (rows) => [{ ...rows[0], product: cm01.id, option: "12oz (360ml)" }, { product: "", option: "", quantity: "1", color: "" }]);
assert.equal(manual.source, "manual");
assert.equal(syncRfqConfiguration(manual, { ...live, quantity: "130" }, cm04.slug, products), manual);
assert.equal(manual.rows.length, 2);

// Ask explicitly replaces the form and resumes following this product's live
// choices, but never acquires cart-clearing provenance from the old list.
const asked = applyExplicitRfqSelection(manual, { ...live, id: "cart-cm01" }, products);
assert.equal(asked.source, "ask");
assert.equal(asked.rows.length, 1);
assert.equal(asked.rows[0].product, cm04.id);
assert.equal(asked.rows[0].sourceItem, undefined);
const askedAgain = syncRfqConfiguration(asked, { ...live, quantity: "140" }, cm04.slug, products);
assert.equal(askedAgain.rows[0].quantity, "140");
const askedItems = buildTumblerRfqSubmission({}, askedAgain.rows, products).submission.inquiryItems;
assert.deepEqual(remainingInquiryItems(draft, askedItems), draft);

// Sending, sent and an uncertain/frozen attempt cannot be overwritten by a
// passive snapshot or another Ask. A definite 400 frees the auto form to correct.
assert.equal(syncRfqConfiguration(synced, { ...live, quantity: "150" }, cm04.slug, products, true), synced);
assert.equal(applyExplicitRfqSelection(synced, { ...live, quantity: "150" }, products, true), synced);
const pending = rfqAttemptForSubmission(null, {}, () => "c624be68-931b-4c10-bc52-11007bb8dfca");
const frozen = rfqAttemptAfterResponse(pending, 502, { ok: false });
assert.equal(syncRfqConfiguration(synced, { ...live, quantity: "150" }, cm04.slug, products, Boolean(frozen)), synced);
const released = rfqAttemptAfterResponse(pending, 400, { ok: false });
assert.equal(syncRfqConfiguration(synced, { ...live, quantity: "150" }, cm04.slug, products, Boolean(released)).rows[0].quantity, "150");

// A new detail scope starts with that model, not an old route's manual/config
// state. The old context snapshot is ignored until the new model publishes one.
const oldSnapshot = { productId: cm01.id, productSlug: cm01.slug, productName: cm01.name, selectedOption: "16oz (500ml)", quantity: "90", color: "White" };
const newRoute = initialRfqSelection(cm04, products);
assert.equal(syncRfqConfiguration(newRoute, oldSnapshot, cm04.slug, products), newRoute);
assert.equal(newRoute.source, "auto");
assert.equal(newRoute.rows[0].quantity, "1");

const oneSummary = tumblerSelectionSummary([{ productSlug: cm04.slug, selectedOption: "8oz", quantity: 1 }])[0];
assert.ok(oneSummary.endsWith("1 unit"));
assert.ok(!oneSummary.endsWith("1 units"));
assert.ok(tumblerSelectionSummary([{ productSlug: cm04.slug, selectedOption: "16oz", quantity: 120 }])[0].endsWith("120 units"));
console.log("PASS RFQ selection sync: CM-01 draft cannot override CM-04, live size/colour/quantity without Ask, general blank, explicit list sources, manual protection, Ask resume without cart loss, frozen/400 policy, new-route reset, singular unit.");
