import { cleanVariantName, getVariantPriceUsd } from "./product-pricing.js";

const isPositivePrice = (price) => typeof price === "number" && Number.isFinite(price) && price > 0;

// Use the same unit-price source as the configurator. Currency links keep each
// quoted amount visible even when a visitor has a different saved preference.
export function buildCoffeeProductJsonLd(product, galleryImages, origin, modelCode) {
    const url = new URL(`/coffee-mug/${product.slug}`, origin).href;
    const audPrice = isPositivePrice(product.fromPriceAud) ? product.fromPriceAud : undefined;
    const variants = product.variants || [];
    const offers = (audPrice ? [undefined] : variants).flatMap((variant) => {
        const price = audPrice ?? getVariantPriceUsd(variant);
        if (!isPositivePrice(price)) return [];
        const currency = audPrice ? "AUD" : "USD";
        const minimum = variant?.moq > 0 ? variant.moq : product.moq;
        return [{
            "@type": "Offer",
            ...(variant ? { name: cleanVariantName(variant) } : {}),
            price: price.toFixed(2),
            priceCurrency: currency,
            url: `${url}?currency=${currency}`,
            description: "Product price only. Shipping and customization are quoted separately.",
            ...(Number.isFinite(minimum) && minimum > 0 ? {
                eligibleQuantity: { "@type": "QuantitativeValue", minValue: minimum, unitCode: "C62", unitText: "pieces" }
            } : {})
        }];
    });
    // Quote-only products have no public offer; do not invent a zero price,
    // stock status or review to make them appear eligible for product snippets.
    if (!offers.length) return undefined;
    return {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        url,
        ...(modelCode ? { sku: modelCode } : {}),
        image: galleryImages.map((image) => image.imageUrl).filter(Boolean),
        description: product.shortDescription || product.description,
        brand: { "@type": "Brand", name: "FlaskWholesale" },
        offers
    };
}
