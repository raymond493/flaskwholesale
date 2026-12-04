import manifest from "./cm04-colour-options.json" with { type: "json" };

export const cm04ColourSlug = manifest.slug;

function imageIdentity(value) {
  try { const url = new URL(value, "https://www.flaskwholesale.com"); return url.origin + url.pathname; } catch { return value; }
}

export function getCM04ColourOption(slug, value, options = manifest.colours) {
  if (slug !== cm04ColourSlug) return undefined;
  return options.find((option) => option.id === value || option.label === value);
}

export function getCM04ColourFields(product) {
  if (product.slug !== cm04ColourSlug) return {};
  const colorOptions = manifest.colours.map((option) => ({ ...option }));
  const originals = product.galleryImages?.length ? product.galleryImages : product.imageUrl ? [{ imageUrl: product.imageUrl, alt: product.name }] : [];
  const byImage = new Map(colorOptions.flatMap((option) => [option.imageUrl, option.legacyImageUrl].filter(Boolean).map((url) => [imageIdentity(url), option])));
  const galleryImages = originals.map((image) => {
    const option = byImage.get(imageIdentity(image.imageUrl));
    return option ? { ...image, imageUrl: option.imageUrl, ...(option.thumbnailUrl ? { thumbnailUrl: option.thumbnailUrl } : {}), ...(option.previewImageUrl ? { previewImageUrl: option.previewImageUrl } : {}), colorId: option.id, alt: option.alt } : { ...image };
  });
  const present = new Set(galleryImages.map((image) => imageIdentity(image.imageUrl)));
  for (const option of colorOptions) {
    if (!present.has(imageIdentity(option.imageUrl))) {
      galleryImages.push({ imageUrl: option.imageUrl, ...(option.thumbnailUrl ? { thumbnailUrl: option.thumbnailUrl } : {}), ...(option.previewImageUrl ? { previewImageUrl: option.previewImageUrl } : {}), alt: option.alt, colorId: option.id });
      present.add(imageIdentity(option.imageUrl));
    }
  }
  return { colors: colorOptions.map((option) => option.label), colorOptions, defaultColorId: manifest.defaultColorId, galleryImages };
}

export function cm04ColourMediaIndex(media, colorId) {
  return media.findIndex((entry) => entry.type === "image" && entry.image.colorId === colorId);
}

export function initialCM04MediaIndex(slug, media, defaultColorId) {
  const match = slug === cm04ColourSlug ? cm04ColourMediaIndex(media, defaultColorId || manifest.defaultColorId) : -1;
  return match >= 0 ? match : 0;
}

export function cm04SelectedImage(slug, color, fallback, options = manifest.colours) {
  return getCM04ColourOption(slug, color, options)?.imageUrl || fallback;
}
