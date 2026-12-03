import quotedSizes from "./tumbler-delivery-estimates.json" with { type: "json" };

// These are separately approved destination quotes for 100 UV-printed tumblers,
// stored as currency minor units. They must never be recalculated from FX rates.
export const deliveryMarkets = {
    AUD: { title: "Australia DDP estimate for 100 tumblers", timing: "Allow about 5 working days for production, then 25 by sea or 7 by air. Request a separate air quote." },
    USD: { title: "US DDP estimate for 100 tumblers", timing: "Allow about 5 working days for production, then 18–25 by sea or 7 by air. Request a separate air quote." },
    CAD: { title: "Canada DDP estimate for 100 tumblers", timing: "Allow about 5 working days for production, then around 28 by sea or 7 by air. Request a separate air quote." },
    GBP: { title: "UK DDP estimate for 100 tumblers", timing: "Allow about 5 working days for production, then around 35 by sea or 7 by air. Request a separate air quote." },
    EUR: { title: "Eurozone DDP estimate for 100 tumblers", timing: "Allow about 5 working days for production. Estimated transit is 38 working days by sea or 7 by air. Request a separate air quote." }
};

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

export function getTumblerDeliveryEstimate(model, variant, currency) {
    if (!Object.hasOwn(deliveryMarkets, currency) || !Object.hasOwn(quotedSizes, model)) return undefined;
    const labels = [variant?.name, variant?.size].filter((value) => typeof value === "string" && value.trim());
    if (!labels.length) return undefined;
    const capacities = labels.map(readCapacity);
    // Extra lid/material words and contradictory labels are not a quoted option.
    if (capacities.some((capacity) => !capacity)) return undefined;
    const matches = quotedSizes[model].filter((quote) => capacities.every((capacity) =>
        (capacity.ounces === undefined || capacity.ounces === quote.oz) &&
        (capacity.millilitres === undefined || capacity.millilitres === quote.ml) &&
        (capacity.number === undefined || capacity.number === quote.oz || capacity.number === quote.ml)
    ));
    if (matches.length !== 1) return undefined;
    const [low, high] = matches[0][currency];
    return { low: low / 100, high: high / 100, currency, market: deliveryMarkets[currency] };
}
