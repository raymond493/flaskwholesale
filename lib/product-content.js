import { coffeeSlug, finalSitePath } from "./site-url.mjs";
import { cache } from "react";
import { createClient } from "@sanity/client";
import { applyCmPurchasePreview } from "./cm-purchase-preview";

const client = createClient({ projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "12npkiv4", dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production", apiVersion: "2026-10-13", useCdn: false, perspective: "published" });

// Product commercial content lives in Sanity. A missing migration document must
// fail the new build instead of silently publishing stale local product data.
export const getProductContent = cache(async () => {
  const content = await client.fetch('*[_id == "coffee-storefront"][0]', {}, { tag: "coffee-storefront-cm05-push-button", next: { revalidate: 3600, tags: ["coffee-product-content"] } });
  if (!content || content.contentVersion !== 1) throw new Error("Sanity coffee-storefront product content is not ready");
  return { ...content, projects: content.projects?.map(project => project.flask_product_path
    ? { ...project, flask_product_path: finalSitePath(project.flask_product_path) }
    : project) };
});

export async function getTumblerCollectionCopy() {
  const copy = (await applyCmPurchasePreview(await getProductContent())).tumblerCollectionCopy;
  if (!copy || ["metaTitle", "metaDescription", "heading", "intro", "moqNote"].some(key => typeof copy[key] !== "string" || !copy[key].trim())) {
    throw new Error("Sanity tumbler collection copy is not ready");
  }
  return copy;
}

export async function getRecentWork() { return (await getProductContent()).projects || []; }
export async function getTumblerCustomizationPages(content) {
  return ((content || await getProductContent()).customizationPages || []).map(page => ({...page,...(page.table?{table:{...page.table,rows:page.table.rows.map(row=>row.cells || row)}}:{})}));
}
export async function getTumblerCustomizationPage(slug) {
  const content = await applyCmPurchasePreview(await getProductContent());
  const page = (await getTumblerCustomizationPages(content)).find(page => page.slug === slug);
  return page ? {...page, uvSidesPriceNote: slug === "uv-printing" ? content.commercialCopy?.uvSidesPriceNote : undefined} : undefined;
}

export async function getProductLanguageContent() {
  const content = await getProductContent();
  const products = await client.fetch('*[_type == "coffeeProduct" && isActive != false && hidden != true]{modelCode,localizedContent}', {}, { tag: "coffee-locales-cm05-push-button", next: { revalidate: 3600, tags: ["coffee-products"] } });
  return {
    productMessages: Object.fromEntries(products.filter(p => p.modelCode && p.localizedContent).map(p => [p.modelCode, Object.fromEntries(Object.entries(p.localizedContent).filter(([key]) => ["es","de","fr"].includes(key)).map(([language,value]) => [language,[value.title,value.summary]]))])),
    productTextTranslations: Object.fromEntries((content.productTextTranslations || []).map(row => [row.source,[row.es,row.de,row.fr]])),
    modelMappings: Object.fromEntries((content.modelMappings || []).map(row => [coffeeSlug(row.slug),row.model])),
  };
}
