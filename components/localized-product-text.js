"use client";
import { useProductContent, useSiteLanguage, T } from "./site-language";
export function useProductTitle() {
    const language = useSiteLanguage();
    const { productMessages = {} } = useProductContent();
    return (code, name) => (code && language !== "en" ? productMessages[code]?.[language]?.[0] : undefined) ?? name;
}
export function LocalizedProductText({ code, field, children }) {
    const language = useSiteLanguage();
    const { productMessages = {} } = useProductContent();
    const translated = code && language !== "en" ? productMessages[code]?.[language] : undefined;
    if (!translated)
        return <T>{children}</T>;
    return translated[field === "title" ? 0 : 1];
}
