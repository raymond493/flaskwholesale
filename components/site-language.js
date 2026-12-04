"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Globe } from "lucide-react";
import { detectLanguage, isSiteLanguage, languageNames } from "@/lib/site-language";
import { messages } from "@/lib/site-messages";
const storageKey = "flaskwholesale-language";
const LanguageContext = createContext({ language: "en", choose: (language) => { void language; } });
export function SiteLanguageProvider({ children, productContent = {} }) {
    const [language, setLanguage] = useState("en");
    const manual = useRef(false);
    useEffect(() => {
        const controller = new AbortController();
        try {
            const saved = localStorage.getItem(storageKey);
            if (isSiteLanguage(saved)) {
                setLanguage(saved);
                manual.current = true;
                return;
            }
        }
        catch { }
        const fallback = () => setLanguage(detectLanguage("", navigator.languages.join(",")));
        fetch("/api/language", { signal: controller.signal })
            .then(async (response) => {
            if (!response.ok)
                throw new Error("Language lookup failed");
            const result = await response.json();
            if (controller.signal.aborted || manual.current)
                return;
            if (isSiteLanguage(result.language))
                setLanguage(result.language);
            else
                fallback();
        })
            .catch(() => { if (!controller.signal.aborted && !manual.current)
            fallback(); });
        return () => controller.abort();
    }, []);
    useEffect(() => { document.documentElement.lang = language; }, [language]);
    function choose(next) {
        manual.current = true;
        setLanguage(next);
        try {
            localStorage.setItem(storageKey, next);
        }
        catch { }
    }
    return <LanguageContext.Provider value={{ language, choose, productContent }}>{children}</LanguageContext.Provider>;
}
export function useSiteLanguage() {
    return useContext(LanguageContext).language;
}
export function useSiteTranslation() {
    const { language, productContent } = useContext(LanguageContext);
    return (value) => language === "en" ? value : (productContent?.productTextTranslations?.[value] ?? messages[value])?.[language === "es" ? 0 : language === "de" ? 1 : 2] ?? value;
}
export function useProductContent() { return useContext(LanguageContext).productContent || {}; }
export function T({ children }) {
    return useSiteTranslation()(children);
}
export function LanguageSelector() {
    const { language, choose } = useContext(LanguageContext);
    const t = useSiteTranslation();
    return <label className="locale-switch">
    <Globe size={16} aria-hidden="true" className="locale-icon"/>
    <select aria-label={t("Language")} value={language} onChange={(event) => {
            const next = event.target.value;
            if (isSiteLanguage(next))
                choose(next);
        }} className="locale-select">
      {Object.entries(languageNames).map(([code, name]) => <option key={code} value={code} lang={code}>{name}</option>)}
    </select>
  </label>;
}
