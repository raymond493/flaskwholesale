import { cache } from "react";
import { createClient } from "@sanity/client";

const client = createClient({ projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "12npkiv4", dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production", apiVersion: "2026-10-13", useCdn: false, perspective: "published" });

// Product commercial content lives in Sanity. A missing migration document must
// fail the new build instead of silently publishing stale local product data.
export const getProductContent = cache(async () => {
  const content = await client.fetch('*[_id == "coffee-storefront"][0]', {}, { tag: "coffee-storefront-commercial-content-20261204-v2", next: { revalidate: 3600, tags: ["coffee-product-content"] } });
  if (!content || content.contentVersion !== 1) throw new Error("Sanity coffee-storefront product content is not ready");
  return content;
});

export async function getRecentWork() { return (await getProductContent()).projects || []; }
export async function getTumblerCustomizationPages() {
  return ((await getProductContent()).customizationPages || []).map(page => ({...page,...(page.table?{table:{...page.table,rows:page.table.rows.map(row=>row.cells || row)}}:{})}));
}
export async function getTumblerCustomizationPage(slug) { return (await getTumblerCustomizationPages()).find(page => page.slug === slug); }

export async function getProductLanguageContent() {
  const content = await getProductContent();
  const products = await client.fetch('*[_type == "coffeeProduct" && isActive != false && hidden != true]{modelCode,localizedContent}', {}, { next: { revalidate: 3600, tags: ["coffee-products"] } });
  return {
    productMessages: Object.fromEntries(products.filter(p => p.modelCode && p.localizedContent).map(p => [p.modelCode, Object.fromEntries(Object.entries(p.localizedContent).filter(([key]) => ["es","de","fr"].includes(key)).map(([language,value]) => [language,[value.title,value.summary]]))])),
    productTextTranslations: Object.fromEntries((content.productTextTranslations || []).map(row => [row.source,[row.es,row.de,row.fr]])),
    modelMappings: Object.fromEntries((content.modelMappings || []).map(row => [row.slug,row.model])),
  };
}
