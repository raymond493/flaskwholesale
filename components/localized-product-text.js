"use client";
import { productMessages } from "@/lib/product-messages";
import { useSiteLanguage, T } from "./site-language";
export function useProductTitle() {
    const language = useSiteLanguage();
    return (code, name) => (code && language !== "en" ? productMessages[code]?.[language]?.[0] : undefined) ?? name;
}
export function LocalizedProductText({ code, field, children }) {
    const language = useSiteLanguage();
    const translated = code && language !== "en" ? productMessages[code]?.[language] : undefined;
    if (!translated)
        return <T>{children}</T>;
    return translated[field === "title" ? 0 : 1];
}
