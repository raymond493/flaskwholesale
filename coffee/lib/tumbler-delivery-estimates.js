function readCapacity(value) {
    const label = String(value).toLowerCase()
        .replace(/\s*[-–—]\s*(?:us)?\$.*$/i, "")
        .replace(/approximately|[\s(),/]/g, "");
    const pair = label.match(/^(\d+)oz(\d+)ml$/);
    if (pair) return { ounces: Number(pair[1]), millilitres: Number(pair[2]) };
    const single = label.match(/^(\d+)(oz|ml)?$/);
    if (!single) return undefined;
    return { [single[2] === "oz" ? "ounces" : single[2] === "ml" ? "millilitres" : "number"]: Number(single[1]) };
}

export function getTumblerDeliveryEstimate(model, variant, currency, deliveredPricing) {
    if (!/^CM-\d{2,3}$/.test(model || "") || !Array.isArray(deliveredPricing?.markets)) return undefined;
    const market = deliveredPricing.markets.find(entry => entry.currency === currency);
    if (!market || !Array.isArray(market.variants)) return undefined;
    const labels = [variant?.name, variant?.size].filter(value => typeof value === "string" && value.trim());
    if (!labels.length) return undefined;
    const capacities = labels.map(readCapacity);
    if (capacities.some(capacity => !capacity)) return undefined;
    const matches = market.variants.filter(quote => capacities.every(capacity =>
        (capacity.ounces === undefined || capacity.ounces === quote.oz) &&
        (capacity.millilitres === undefined || capacity.millilitres === quote.ml) &&
        (capacity.number === undefined || capacity.number === quote.oz || capacity.number === quote.ml)
    ));
    if (matches.length !== 1) return undefined;
    const quote = matches[0];
    if (!Number.isSafeInteger(quote.lowMinorUnits) || !Number.isSafeInteger(quote.highMinorUnits) || quote.lowMinorUnits < 0 || quote.highMinorUnits < quote.lowMinorUnits) return undefined;
    return { low: quote.lowMinorUnits / 100, high: quote.highMinorUnits / 100, currency, market };
}
