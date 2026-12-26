export const SITE_ORIGIN = "https://www.flaskwholesale.com";

// The original Sanity key is also used in saved inquiries.
export const cm02CmsSlug = "12oz-stainless-steel-insulated-coffee-mug";
export const cm02Slug = "14oz-stainless-steel-insulated-coffee-mug";
export const coffeeSlug = slug => slug === cm02CmsSlug ? cm02Slug : slug;

// Keep public legacy URLs working while using their final destinations in the sitemap.
export const permanentRedirects = [
  { source: `/coffee-mug/${cm02CmsSlug}`, destination: `/coffee-mug/${cm02Slug}`, permanent: true },
  { source: "/product", destination: "/products", permanent: true },
  { source: "/product/page/:page", destination: "/products/page/:page", permanent: true },
  { source: "/product-category/water-bottle", destination: "/product-category/water-bottles", permanent: true },
  { source: "/product-category/stainless-steel-tumblers", destination: "/product-category/tumblers-mugs", permanent: true },
  { source: "/cases", destination: "/case", permanent: true },
  { source: "/custom-solutions", destination: "/stainless-steel-drinkware-custom-solutions", permanent: true },
  { source: "/manufacturing-process", destination: "/insulated-bottle-manufacturing-process", permanent: true },
  { source: "/material-preparation", destination: "/insulated-bottle-manufacturing-process/material-preparation", permanent: true },
  { source: "/bottle-body-forming", destination: "/insulated-bottle-manufacturing-process/bottle-body-forming", permanent: true },
  { source: "/welding-process", destination: "/insulated-bottle-manufacturing-process/welding-process", permanent: true },
  { source: "/vacuum-extraction", destination: "/insulated-bottle-manufacturing-process/vacuum-extraction", permanent: true },
  { source: "/electrolytic-cleaning", destination: "/insulated-bottle-manufacturing-process/electrolytic-cleaning", permanent: true },
  { source: "/polishing-and-coloring", destination: "/insulated-bottle-manufacturing-process/polishing-and-coloring", permanent: true },
  { source: "/lid-injection-molding", destination: "/insulated-bottle-manufacturing-process/lid-injection-molding", permanent: true },
  { source: "/faq", destination: "/wholesale-stainless-steel-bottle-faq", permanent: true },
  { source: "/stainless-steel-drinkware-custom-solutions/custom-mold-service", destination: "/stainless-steel-drinkware-custom-solutions/custom-drinkware-mold", permanent: true },
];

export function sitePath(value) {
  const pathname = new URL(value, SITE_ORIGIN).pathname;
  return pathname.replace(/\/+$/, "") || "/";
}

export function canonicalUrl(path) {
  return `${SITE_ORIGIN}${sitePath(path)}`;
}

function redirectDestination(path, rule) {
  const sourceParts = rule.source.split("/");
  const pathParts = path.split("/");
  if (sourceParts.length !== pathParts.length) return null;
  const params = {};
  for (let index = 0; index < sourceParts.length; index += 1) {
    const part = sourceParts[index];
    if (part.startsWith(":")) params[part.slice(1)] = pathParts[index];
    else if (part !== pathParts[index]) return null;
  }
  return rule.destination.replace(/:([A-Za-z_][A-Za-z0-9_]*)/g, (_, key) => params[key]);
}

export function finalSitePath(value) {
  let path = sitePath(value);
  const visited = new Set();
  while (!visited.has(path)) {
    visited.add(path);
    const destination = permanentRedirects.map((rule) => redirectDestination(path, rule)).find(Boolean);
    if (!destination) return path;
    path = sitePath(destination);
  }
  throw new Error(`Circular site redirect for ${value}`);
}
