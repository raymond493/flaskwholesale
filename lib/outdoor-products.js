import "server-only";
import { headers } from "next/headers";
import { createClient } from "@sanity/client";
import { sanityConfig } from "./sanity";
import { readOutdoorPreview, localPreviewAllowed, outdoorPreviewEnabled } from "./outdoor-preview.mjs";
import { getProducts as getCoffeeProducts } from "../coffee/lib/products";
const client = createClient({ ...sanityConfig, useCdn: false, perspective: "published" });
async function requestHostname() {
  const requestHeaders = await headers(); // Never swallow Next dynamic control flow.
  try { return new URL(`http://${requestHeaders.get("host")}`).hostname; } catch { return ""; }
}
export async function isOutdoorLocalPreview() { return Boolean(process.env.NODE_ENV === "development" && !process.env.VERCEL && process.env.FLASK_OUTDOOR_PREVIEW_FILE && localPreviewAllowed(process.env, await requestHostname())); }
export async function getOutdoorProducts() {
  const preview = process.env.NODE_ENV === "development" && !process.env.VERCEL && process.env.FLASK_OUTDOOR_PREVIEW_FILE ? await readOutdoorPreview(process.env, await requestHostname()) : null;
  if (outdoorPreviewEnabled(process.env) && !preview) throw Error("Local outdoor preview requires a loopback host");
  const products = preview || await client.fetch('*[_type == "outdoorProduct" && isActive == true && hidden != true] | order(order asc){..., "imageUrl":coalesce(mainImage.asset->url,imageUrl),"videoPosterUrl":coalesce(videoPosterImage.asset->url,videoPosterUrl),"galleryImages":galleryImages[]{...,"imageUrl":coalesce(image.asset->url,imageUrl)},"colorOptions":colorOptions[]{...,"imageUrl":coalesce(image.asset->url,imageUrl)}}', {}, { tag: "outdoor-lid-options-20261211", next: { revalidate: 3600, tags: ["outdoor-products"] } });
  return products.map(p => ({ ...p, id: p._id.replace(/^drafts\./,""), slug: typeof p.slug === "string" ? p.slug : p.slug?.current, variants: p.variants || [], colors: p.colors || [], galleryImages: p.galleryImages || [], features: p.features || [] }));
}
export async function getInquiryCatalog() {
  const [coffee, outdoor] = await Promise.all([getCoffeeProducts(), getOutdoorProducts()]);
  return [...coffee, ...outdoor];
}
