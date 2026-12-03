import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import quotes from "../coffee/lib/tumbler-delivery-estimates.json" with { type: "json" };
import { getTumblerDeliveryEstimate, deliveryMarkets } from "../coffee/lib/tumbler-delivery-estimates.js";
import { productCode } from "../coffee/lib/catalog.js";

const cm04 = { name: "8oz (280ml)", size: "8oz (280ml)" };
assert.deepEqual(getTumblerDeliveryEstimate("CM-04", cm04, "AUD"), { low: 6.23, high: 7.08, currency: "AUD", market: deliveryMarkets.AUD });
assert.equal(getTumblerDeliveryEstimate("CM-04", cm04, "USD").low, 4.77);
assert.equal(getTumblerDeliveryEstimate("CM-04", cm04, "GBP").high, 3.64);
assert.equal(getTumblerDeliveryEstimate("CM-04", cm04, "EUR").low, 3.87);
assert.equal(getTumblerDeliveryEstimate("CM-04", { name: "12oz", size: "12oz (380ml)" }, "AUD").low, 6.74);
assert.equal(getTumblerDeliveryEstimate("CM-07", { name: "20oz / 590ml", size: "20oz / approximately 590ml" }, "CAD").high, 8.69);

for (const [model, variant, currency] of [
    ["CM-04", cm04, "JPY"], ["CM-99", cm04, "USD"], ["__proto__", cm04, "USD"],
    ["CM-04", { name: "8oz with new lid", size: "8oz (280ml)" }, "USD"],
    ["CM-04", { name: "8oz", size: "12oz (380ml)" }, "USD"],
    ["CM-04", { name: "12oz (400ml)", size: "12oz (400ml)" }, "USD"],
    ["CM-04", { name: "", size: "" }, "USD"]
]) assert.equal(getTumblerDeliveryEstimate(model, variant, currency), undefined);

let endpointChecks = 0;
for (const [model, sizes] of Object.entries(quotes)) {
    for (const size of sizes) {
        const variant = { name: `${size.oz}oz${size.ml ? ` (${size.ml}ml)` : ""}` };
        for (const currency of Object.keys(deliveryMarkets)) {
            const range = getTumblerDeliveryEstimate(model, variant, currency);
            assert.deepEqual([range.low * 100, range.high * 100].map(Math.round), size[currency]);
            endpointChecks += 1;
        }
    }
}
assert.equal(Object.keys(quotes).length, 16);
assert.equal(endpointChecks, 120);

if (process.argv[2]) {
    const products = JSON.parse(readFileSync(process.argv[2], "utf8"));
    let variantChecks = 0;
    for (const product of products) for (const variant of product.variants) {
        for (const currency of Object.keys(deliveryMarkets)) {
            assert.ok(getTumblerDeliveryEstimate(productCode(product.slug), variant, currency), `${product.slug} ${variant.name} ${currency}`);
            variantChecks += 1;
        }
    }
    assert.equal(variantChecks, 120);
}
console.log("PASS: 16 models, 24 sizes, 120 independent market ranges; unsupported and unquoted options omitted.");
