"use client";

import { useSiteTranslation as useBaseTranslation } from "@/components/site-language";

// These additions belong to the coffee-mug area; the rest of Flask keeps its
// current language dictionary and behaviour.
export function useSiteTranslation() {
  return useBaseTranslation();
}

export function T({ children }) {
  return useSiteTranslation()(children);
}
