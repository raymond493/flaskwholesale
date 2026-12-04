import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import quotes from "../coffee/lib/tumbler-delivery-estimates.json" with { type: "json" };
import { getTumblerDeliveryEstimate as fromCMS } from "../coffee/lib/tumbler-delivery-estimates.js";
import { productCode } from "../coffee/lib/catalog.js";

const deliveryMarkets=Object.fromEntries(["AUD","USD","CAD","GBP","EUR"].map(currency=>[currency,{currency,title:`CMS ${currency} market`,timing:"CMS lead time"}]));
const cmsPricing=Object.fromEntries(Object.entries(quotes).map(([model,sizes])=>[model,{markets:Object.entries(deliveryMarkets).map(([currency,market])=>({...market,variants:sizes.map(size=>({oz:size.oz,ml:size.ml,lowMinorUnits:size[currency][0],highMinorUnits:size[currency][1]}))}))}]));
const getTumblerDeliveryEstimate=(model,variant,currency)=>fromCMS(model,variant,currency,cmsPricing[model]);

const cm04 = { name: "8oz (280ml)", size: "8oz (280ml)" };
assert.deepEqual(getTumblerDeliveryEstimate("CM-04", cm04, "AUD"), { low: 6.23, high: 7.08, currency: "AUD", market: cmsPricing["CM-04"].markets.find(m=>m.currency==="AUD") });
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

// The runtime must use supplied CMS data, never the former local price table.
assert.equal(fromCMS("CM-04",cm04,"AUD"),undefined);
const changedPricing=structuredClone(cmsPricing["CM-04"]);
changedPricing.markets[0].variants[0].lowMinorUnits=999;
changedPricing.markets[0].variants[0].highMinorUnits=1000;
changedPricing.markets[0].timing="Edited in Sanity";
assert.equal(fromCMS("CM-04",cm04,"AUD",changedPricing).low,9.99);
assert.equal(fromCMS("CM-04",cm04,"AUD",changedPricing).market.timing,"Edited in Sanity");
if (process.argv.includes("--live-sanity")) {
    const {createClient}=await import("@sanity/client");
    const client=createClient({projectId:"12npkiv4",dataset:"production",apiVersion:"2026-10-13",useCdn:false});
    const products=await client.fetch('*[_type=="coffeeProduct" && isActive!=false && hidden!=true]{slug,modelCode,variants,deliveredPricing}');
    let variantChecks=0;
    for(const product of products)for(const variant of product.variants)for(const currency of Object.keys(deliveryMarkets)){
        const model=productCode(product),range=fromCMS(model,variant,currency,product.deliveredPricing);
        assert.ok(range,`${product.slug} ${variant.name} ${currency}`);
        const approved=getTumblerDeliveryEstimate(model,variant,currency);
        assert.deepEqual([range.low,range.high],[approved.low,approved.high]);
        variantChecks++;
    }
    assert.equal(variantChecks,120);
}
console.log("PASS CMS delivery prices: 16 models, 24 sizes, 120 independent approved ranges; CMS edits authoritative, no fallback quotes for unsupported options.");
