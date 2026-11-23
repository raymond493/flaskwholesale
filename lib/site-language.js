export const languageNames = { en: "English", es: "Español", de: "Deutsch", fr: "Français" };
export function isSiteLanguage(value) {
    return typeof value === "string" && Object.hasOwn(languageNames, value);
}
const countryLanguages = Object.create(null);
for (const [language, countries] of [
    ["es", "ES MX AR BO CL CO CR CU DO EC SV GT HN NI PA PY PE PR UY VE GQ"],
    ["de", "DE AT LI"],
    ["fr", "FR MC SN CI BJ BF TG ML NE GN CD CG GA TD DJ"]
]) {
    for (const country of countries.split(" "))
        countryLanguages[country] = language;
}
export function detectLanguage(country, acceptLanguage) {
    const preferred = acceptLanguage.split(",").map((entry) => {
        const [tag, quality] = entry.trim().split(";");
        return { language: tag.toLowerCase().split("-")[0], weight: quality ? Number(quality.trim().replace(/^q=/, "")) : 1 };
    }).filter(({ weight }) => weight > 0).sort((a, b) => b.weight - a.weight);
    const browser = preferred.find(({ language }) => isSiteLanguage(language))?.language;
    return countryLanguages[country.toUpperCase()] ?? (isSiteLanguage(browser) ? browser : "en");
}
