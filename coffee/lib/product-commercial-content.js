const requiredCopyFields = ["deliveredPriceNote", "productPriceOnlyNote", "seaEstimateLabel", "seaDeliveredUnitSuffix", "inclusions"];

export function getProductCommercialContent(product, storefront) {
    const copy = storefront?.commercialCopy;
    if (!copy || requiredCopyFields.some(field => typeof copy[field] !== "string" || !copy[field].trim()) || !Array.isArray(copy.marketNotes) || !Array.isArray(copy.productBenefits) || copy.productBenefits.some(benefit => !benefit.label || !["artwork", "quote", "delivery"].includes(benefit.icon))) {
        throw new Error("Sanity product commercial content is not ready");
    }
    if (product.modelCode && (typeof product.colourMixingNote !== "string" || !product.colourMixingNote.trim())) {
        throw new Error("Sanity product colour mixing note is not ready");
    }
    return copy;
}

export function commercialMarketNote(copy, currency) {
    return copy?.marketNotes?.find(market => market.currency === currency)?.note;
}
