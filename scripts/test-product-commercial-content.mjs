import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createClient } from "@sanity/client";
import { commercialMarketNote, getProductCommercialContent } from "../coffee/lib/product-commercial-content.js";

const copy = {
    deliveredPriceNote: "CMS price explanation", productPriceOnlyNote: "CMS product-only explanation",
    seaEstimateLabel: "CMS sea estimate", seaDeliveredUnitSuffix: "CMS delivered unit",
    inclusions: "CMS inclusions", marketNotes: [{currency: "EUR", note: "CMS destination"}],
    productBenefits: [{icon: "artwork", label: "CMS artwork condition"}]
};
const product = {modelCode: "CM-04", colourMixingNote: "CMS mixing condition"};
assert.equal(getProductCommercialContent(product, {commercialCopy: copy}), copy);
assert.equal(commercialMarketNote(copy, "EUR"), "CMS destination");
assert.equal(commercialMarketNote(copy, "USD"), undefined);
assert.equal(commercialMarketNote({...copy, marketNotes: [{currency: "USD", note: "Changed CMS destination"}]}, "USD"), "Changed CMS destination");
assert.throws(() => getProductCommercialContent(product, {}), /commercial content is not ready/);
assert.throws(() => getProductCommercialContent({...product, colourMixingNote: undefined}, {commercialCopy: copy}), /colour mixing note is not ready/);
for (const field of ["deliveredPriceNote", "productPriceOnlyNote", "seaEstimateLabel", "seaDeliveredUnitSuffix", "inclusions"]) {
    assert.throws(() => getProductCommercialContent(product, {commercialCopy: {...copy, [field]: ""}}), /commercial content is not ready/);
}
const source = readFileSync(new URL("../coffee/components/product-quote-configurator.js", import.meta.url), "utf8");
for (const oldFallback of ["The prices **above**", "Each size has its own minimum order.", "Based on delivery to Madrid", "Includes UV printing, customs", "Allow about 5 working days"]) {
    assert.ok(!source.includes(oldFallback), `Commercial statement must not be hardcoded in the configurator: ${oldFallback}`);
}
if (process.argv.includes("--live-sanity")) {
    const client = createClient({projectId: "12npkiv4", dataset: "production", apiVersion: "2026-10-13", useCdn: false});
    const {storefront, products} = await client.fetch('{"storefront":*[_id=="coffee-storefront"][0]{commercialCopy},"products":*[_type=="coffeeProduct" && isActive!=false && hidden!=true]{modelCode,colourMixingNote,deliveredPricing}}');
    assert.equal(products.length, 16);
    for (const entry of products) {
        const liveCopy = getProductCommercialContent(entry, storefront);
        assert.equal(entry.colourMixingNote, "Each size has its own minimum order. You can mix colours within that size.");
        assert.ok(commercialMarketNote(liveCopy, "EUR").includes("Madrid, Spain"));
        for (const market of entry.deliveredPricing.markets) assert.ok(market.timing && market.title);
    }
}
console.log("PASS commercial content: Sanity statements are authoritative; missing statements reject build, currency notes configurable, no local fallback copy; optional live 16-product check.");
