"use client";

import { useSiteLanguage, useSiteTranslation as useBaseTranslation } from "@/components/site-language";
import messages from "@/coffee/lib/tumbler-messages.json";
import summaries from "@/coffee/lib/tumbler-summary-messages.json";

// These additions belong to the coffee-mug area; the rest of Flask keeps its
// current language dictionary and behaviour.
export function useSiteTranslation() {
  const language = useSiteLanguage();
  const base = useBaseTranslation();
  const index = { es: 0, de: 1, fr: 2 }[language];
  return (value) => typeof value === "string" && index !== undefined
    ? (messages[value] || summaries[value])?.[index] ?? base(value)
    : value;
}

export function T({ children }) {
  return useSiteTranslation()(children);
}
