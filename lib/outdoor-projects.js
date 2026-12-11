import "server-only";
import { readFile } from "node:fs/promises";
import { createClient } from "@sanity/client";
import { sanityConfig } from "./sanity";
import { isOutdoorLocalPreview } from "./outdoor-products";

const client = createClient({ ...sanityConfig, useCdn: false, perspective: "published" });
export const outdoorProjectsQuery = `*[_type == "outdoorProject" && defined(photo.asset) && product->_type == "outdoorProduct" && product->isActive == true && product->hidden != true] | order(order asc, title asc){
  "key":slug.current, title, context, description, sourceUrl,
  "model":product->modelCode, "productSlug":coalesce(product->slug.current,product->slug),
  "imageUrl":photo.asset->url, "width":photo.asset->metadata.dimensions.width, "height":photo.asset->metadata.dimensions.height, "alt":photo.alt
}`;

export async function getOutdoorProjects() {
  if (await isOutdoorLocalPreview()) {
    // This snapshot is built from verified Sanity draft references and only read on loopback.
    try {
      const input = JSON.parse(await readFile(process.env.FLASK_OUTDOOR_PREVIEW_FILE + ".recent-work.json", "utf8"));
      if (input.schemaVersion !== 1 || !Array.isArray(input.projects)) throw new Error("Invalid outdoor project preview");
      return input.projects;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  return await client.fetch(outdoorProjectsQuery, {}, {next:{revalidate:3600,tags:["outdoor-projects","outdoor-products"]}});
}
