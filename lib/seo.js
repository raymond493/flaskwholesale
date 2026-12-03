import { canonicalUrl } from "@/lib/site-url.mjs";

export function canonicalMetadata(path) {
  return { alternates: { canonical: canonicalUrl(path) } };
}
