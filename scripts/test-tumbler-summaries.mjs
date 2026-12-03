import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getReviewedCM04ColourFields, getReviewedTumblerSummary } from "../coffee/lib/tumbler-summaries.js";

const reviews = JSON.parse(readFileSync(new URL("../coffee/lib/tumbler-summary-data.json", import.meta.url), "utf8"));
const messages = JSON.parse(readFileSync(new URL("../coffee/lib/tumbler-summary-messages.json", import.meta.url), "utf8"));
const productsFile = process.argv[2];
assert.equal(Object.keys(reviews).length, 16);
assert.ok(Object.values(reviews).every(({ summary }) => messages[summary]));
assert.ok(Object.values(messages).every((translations) => translations.length === 3 && translations.every(Boolean)));

// A future editor's wording, missing copy, and products outside the reviewed set
// must not silently inherit this tumbler release's approved wording.
const cm04 = "280ml-380ml-double-wall-insulated-coffee-tumbler";
assert.equal(getReviewedTumblerSummary(cm04, "A future CMS product update."), "A future CMS product update.");
assert.equal(getReviewedTumblerSummary(cm04, undefined), undefined);
assert.equal(getReviewedTumblerSummary("an-unreviewed-product", reviews["CM-04"].reviewedSource), reviews["CM-04"].reviewedSource);
assert.equal(getReviewedTumblerSummary("constructor", "Untouched."), "Untouched.");
assert.equal(getReviewedTumblerSummary(cm04, reviews["CM-04"].reviewedSource), reviews["CM-04"].summary);
assert.match(reviews["CM-04"].summary, /12 stock colours/);
assert.ok(Object.values(reviews).every(({ summary }) => !/\b\d+\s*(?:oz|ml)\b/i.test(summary)));

const colourReviews = JSON.parse(readFileSync(new URL("../coffee/lib/cm04-colour-content.json", import.meta.url), "utf8"));
const reviewedCM04 = { slug: cm04, ...Object.fromEntries(Object.entries(colourReviews).map(([field, review]) => [field, review.reviewedSource])) };
const reviewedBefore = JSON.stringify(reviewedCM04);
const colourUpdates = getReviewedCM04ColourFields(reviewedCM04);
assert.deepEqual(Object.keys(colourUpdates).sort(), ["faqText", "features", "specificationsText"]);
assert.equal(colourUpdates.features[2], "12 stock colours");
assert.match(colourUpdates.specificationsText, /12 stock colours\. Confirm availability for your selected size\./);
assert.match(colourUpdates.faqText, /12 stock colours\. Confirm availability for your selected size\./);
assert.equal(JSON.stringify(reviewedCM04), reviewedBefore);
assert.deepEqual(getReviewedCM04ColourFields({ ...reviewedCM04, slug: "12oz-stainless-steel-insulated-coffee-mug" }), {});
const futureCopy = { ...reviewedCM04, features: ["New CMS features"], faqText: "New CMS FAQ", specificationsText: "New CMS specifications" };
assert.deepEqual(getReviewedCM04ColourFields(futureCopy), {});
assert.ok(messages["12 stock colours"] && messages["12 stock colours. Confirm availability for your selected size."]);
console.log("PASS CM-04 colour consistency: three exact-field guards, future CMS priority and scoped translations.");

if (productsFile) {
    const products = JSON.parse(readFileSync(productsFile, "utf8"));
    assert.equal(products.length, 16);
    const before = JSON.stringify(products);
    const changed = products.map((product) => getReviewedTumblerSummary(product.slug, product.shortDescription));
    assert.equal(changed.filter((summary, index) => summary !== products[index].shortDescription).length, 16);
    assert.ok(changed.every((summary) => Object.values(reviews).some((review) => review.summary === summary)));
    assert.equal(JSON.stringify(products), before, "Price, MOQ, colours and all other source fields remain unchanged.");
    console.log("PASS current published catalog: 16 reviewed summaries, source fields unchanged.");
}
console.log("PASS summary guard: future CMS edits, unknown models, missing copy and 3-language coverage.");
