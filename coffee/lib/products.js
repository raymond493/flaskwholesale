import { createClient } from "@sanity/client";
import { coffeeSlug, cm02CmsSlug, cm02Slug } from "../../lib/site-url.mjs";
import { catalogVariants, productCode } from "./catalog";
import { getCM04ColourFields } from "./cm04-colours";
import { applyCmPurchasePreview } from "../../lib/cm-purchase-preview";

const client = createClient({ projectId: "12npkiv4", dataset: "production", apiVersion: "2026-10-13", useCdn: false });
const options = { tag: "coffee-catalog-cm08-20261229", next: { revalidate: 3600, tags: ["coffee-products"] } };
const catalogOptions = { ...options, tag: "coffee-catalog-cm05-cm17-ddp-20261230" };
const refreshedModels = new Set(["CM-01", "CM-02", "CM-05", "CM-09", "CM-17"]);
const projection = `{..., "colorOptions": colorOptions[]{..., "imageUrl": coalesce(image.asset->url,imageUrl)}}`;
const imageWidth = (url,width,thumbnail=false) => { if (!url) return undefined; const result=new URL(url); if(width)result.searchParams.set("w",String(width));result.searchParams.set("fit","max");result.searchParams.set("fm",thumbnail?"webp":"png");result.searchParams.delete("auto");if(thumbnail)result.searchParams.set("q","95");else result.searchParams.delete("q");return result.toString(); };
const normalize = (p) => {
  const colorOptions=(p.colorOptions || []).map(option=>({...option,imageUrl:imageWidth(option.imageUrl),previewImageUrl:imageWidth(option.imageUrl,720),thumbnailUrl:imageWidth(option.imageUrl,180,true)}));
  const source={...p,slug:coffeeSlug(p.slug),colorOptions};
  return { ...source, id: p._id, variants: catalogVariants(p), colors: p.colors || [], tags: p.tags || [], features: p.features || [], galleryImages: p.galleryImages || [], videoUrls: p.videoUrls || [], ...getCM04ColourFields(source) };
};
export async function getProductsByCollection() {
  const products = await client.fetch('*[_type == "coffeeProduct" && isActive != false && hidden != true]'+projection, {}, catalogOptions);
  const approved = await Promise.all(products.map(applyCmPurchasePreview));
  return approved.map(normalize).sort((a,b) => (a.collectionRanks?.find(r=>r.slug === "insulated-tumblers")?.position ?? 999) - (b.collectionRanks?.find(r=>r.slug === "insulated-tumblers")?.position ?? 999) || a.name.localeCompare(b.name));
}
export const getProducts = getProductsByCollection;
export async function getProductBySlug(slug) {
  const p = await client.fetch('*[_type == "coffeeProduct" && isActive != false && hidden != true && slug == $slug][0]'+projection, {slug: slug === cm02Slug ? cm02CmsSlug : slug}, refreshedModels.has(productCode(slug)) ? catalogOptions : options);
  return p ? normalize(await applyCmPurchasePreview(p)) : null;
}
// Slugs are unchanged by a local purchasing preview; keep static param discovery request-independent.
export async function getProductSlugs() { return (await client.fetch('*[_type == "coffeeProduct" && isActive != false && hidden != true].slug', {}, catalogOptions)).map(coffeeSlug); }
export async function getProductOptions() { return (await getProducts()).map(({id,name,slug,variants,modelCode})=>({id,name,slug,variants,modelCode})); }
export async function getRelatedProducts(product) { return (await getProducts()).filter(p=>p.id !== product.id).slice(0,4); }
export async function getInsulatedTumblerCustomization() {
  return client.fetch('*[_id == "coffee-customization"][0]', {}, options);
}
