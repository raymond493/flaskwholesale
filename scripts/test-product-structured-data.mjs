import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { catalogVariants, productCode } from "../coffee/lib/catalog.js";
import { buildCoffeeProductJsonLd } from "../coffee/lib/product-structured-data.js";

const origin = "https://www.flaskwholesale.com";
const product = {
    name: "8oz / 12oz / 16oz Double-Wall Insulated Coffee Tumbler",
    slug: "280ml-380ml-double-wall-insulated-coffee-tumbler",
    description: "A coffee tumbler.",
    moq: 50,
    variants: [
        { name: "8oz (280ml) – US$3.14", size: "8oz (280ml)", priceUsd: 3.14, moq: 50 },
        { name: "12oz (380ml) – US$3.39", size: "12oz (380ml)", priceUsd: 3.39, moq: 100 },
        { name: "16oz (480ml) – US$3.51", size: "16oz (480ml)", priceUsd: 3.51 }
    ]
};
const images = [{ imageUrl: "https://example.com/tumbler.jpg" }];
const data = buildCoffeeProductJsonLd(product, images, origin, "CM-04");
assert.equal(data.sku, "CM-04");
assert.deepEqual(data.offers.map((offer) => offer.price), ["3.14", "3.39", "3.51"]);
assert.deepEqual(data.offers.map((offer) => offer.eligibleQuantity.minValue), [50, 100, 50]);
assert.ok(data.offers.every((offer) => offer["@type"] === "Offer" && offer.priceCurrency === "USD"));
assert.ok(data.offers.every((offer) => new URL(offer.url).searchParams.get("currency") === "USD"));
assert.ok(data.offers.every((offer) => !offer.availability && !offer.review && !offer.aggregateRating));
assert.ok(data.offers.every((offer) => offer.description.includes("Shipping and customization are quoted separately")));

// A legacy price embedded in the visible size label remains a real USD offer.
const labelPrice = buildCoffeeProductJsonLd({ ...product, variants: [{ name: "12oz – US$3.26", size: "12oz" }] }, images, origin);
assert.equal(labelPrice.offers[0].price, "3.26");
assert.equal(labelPrice.offers[0].name, "12oz");

// No public or valid price must not create a misleading free-product offer.
for (const invalid of [undefined, 0, -1, Infinity, NaN]) {
    assert.equal(buildCoffeeProductJsonLd({ ...product, variants: [{ name: "Quote", priceUsd: invalid }] }, images, origin), undefined);
}
const unknownMoq = buildCoffeeProductJsonLd({ ...product, moq: 0, variants: [{ name: "12oz", priceUsd: 3.26 }] }, images, origin);
assert.equal(unknownMoq.offers[0].eligibleQuantity, undefined);

// Preserve the existing displayed AUD-price priority without claiming stock.
const aud = buildCoffeeProductJsonLd({ ...product, fromPriceAud: 4.72 }, images, origin);
assert.equal(aud.offers.length, 1);
assert.equal(aud.offers[0].priceCurrency, "AUD");
assert.equal(aud.offers[0].price, "4.72");
console.log("PASS product schema: real variant prices, currency links, applicable MOQ, quote-only omission, no invented stock/reviews, AUD fallback.");

const catalogFile = process.argv[2];
if (catalogFile) {
    const products = JSON.parse(readFileSync(catalogFile, "utf8"));
    let checkedOffers = 0;
    for (const product of products) {
        const normalized = { ...product, variants: catalogVariants(product) };
        const images = product.galleryImages?.length ? product.galleryImages : [{ imageUrl: product.imageUrl }];
        const data = buildCoffeeProductJsonLd(normalized, images, origin, productCode(product.slug));
        assert.ok(data?.offers.length, `${product.slug}: expected its visible public price in schema`);
        assert.equal(data.url, `${origin}/coffee-mug/${product.slug}`);
        assert.ok(data.offers.every((offer) => Number(offer.price) > 0 && offer.priceCurrency === "USD"));
        assert.deepEqual(data.offers.map((offer) => Number(offer.price)), normalized.variants.map((variant) => Number(variant.priceUsd.toFixed(2))));
        checkedOffers += data.offers.length;
    }
    console.log(`PASS live catalog fixture: ${products.length} products, ${checkedOffers} publicly displayed USD variant offers.`);
}
