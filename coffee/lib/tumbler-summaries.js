import { productCode } from "./catalog.js";
import reviewedSummaries from "./tumbler-summary-data.json" with { type: "json" };
import reviewedCM04Colours from "./cm04-colour-content.json" with { type: "json" };

// Apply the reviewed wording only while the CMS still contains its reviewed source.
// A later product edit must remain visible without another code release.
export function getReviewedTumblerSummary(slug, cmsSummary) {
    const model = productCode(slug);
    const review = typeof model === "string" && Object.hasOwn(reviewedSummaries, model)
        ? reviewedSummaries[model]
        : undefined;
    return review && cmsSummary === review.reviewedSource ? review.summary : cmsSummary;
}

// These three CM-04 fields still described its previous four-colour range.
// Match the entire reviewed field so later CMS wording remains authoritative.
export function getReviewedCM04ColourFields(product) {
    if (productCode(product.slug) !== "CM-04") return {};
    const updated = {};
    for (const [field, review] of Object.entries(reviewedCM04Colours)) {
        const current = product[field];
        const matches = Array.isArray(review.reviewedSource)
            ? Array.isArray(current) && current.length === review.reviewedSource.length
                && current.every((item, index) => item === review.reviewedSource[index])
            : current === review.reviewedSource;
        if (matches) updated[field] = Array.isArray(review.value) ? [...review.value] : review.value;
    }
    return updated;
}
