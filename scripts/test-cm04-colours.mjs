import assert from "node:assert/strict";
import { createClient } from "@sanity/client";
import legacyFixture from "../coffee/lib/cm04-colour-options.json" with { type: "json" };
const manifest={...legacyFixture,colours:legacyFixture.colours.map(option=>({...option,imageUrl:`https://cdn.sanity.io/images/cmsfixture/production/${option.id}-1254x1254.png`,previewImageUrl:`https://cdn.sanity.io/images/cmsfixture/production/${option.id}-1254x1254.png?w=720&fm=png`,thumbnailUrl:`https://cdn.sanity.io/images/cmsfixture/production/${option.id}-1254x1254.png?w=180&fm=webp&q=95`}))};
import { cm04ColourMediaIndex, cm04SelectedImage, getCM04ColourFields, getCM04ColourOption, initialCM04MediaIndex } from "../coffee/lib/cm04-colours.js";
import { productGalleryMedia } from "../coffee/lib/product-media.js";
import { buildTumblerRfqSubmission, rfqRowFromSelection } from "../coffee/lib/rfq-selection.js";

assert.equal(manifest.colours.length, 12);
assert.equal(new Set(manifest.colours.map((option) => option.id)).size, 12);
assert.equal(new Set(manifest.colours.map((option) => option.label)).size, 12);
assert.equal(new Set(manifest.colours.map((option) => option.imageUrl)).size, 12);
assert.equal(manifest.defaultColorId, "lavender");
assert.ok(manifest.colours.every((option) => /^#[\da-f]{6}$/i.test(option.hex) && option.alt));
assert.ok(manifest.colours.every((option) => option.imageUrl.startsWith("https://cdn.sanity.io/images/") && option.thumbnailUrl?.startsWith("https://cdn.sanity.io/images/")));

const existingColours = manifest.colours.filter((option) => option.legacyImageUrl).reverse();
assert.equal(existingColours.length, 9);
// Old CDN URLs, including query transforms, must be replaced at their original
// gallery positions. Lavender deliberately is not the first original image.
const originals = [
  ...existingColours.map((option) => ({ imageUrl: option.legacyImageUrl + (option.id === "lavender" ? "?w=900&auto=format" : ""), thumbnailUrl: "/old-thumbnail.webp", alt: "Previous CMS caption", sourceKey: option.id, crop: { left: 0.05 } })),
  ...Array.from({ length: 12 }, (_, index) => ({ imageUrl: `/original-details/${index}.webp`, alt: `Original detail ${index}` }))
];
const raw = { colorOptions: manifest.colours, defaultColorId:manifest.defaultColorId, slug: manifest.slug, name: "CM04", imageUrl: "/original-hero.webp", galleryImages: originals, colors: ["Old CMS colour"], variants: [{ name: "8oz (280ml)", size: "8oz (280ml)", priceUsd: 3.14 }, { name: "12oz (380ml)", size: "12oz (380ml)", priceUsd: 3.39 }], videoUrls: ["https://youtu.be/abcdefghijk"] };
const before = JSON.stringify(raw);
const fields = getCM04ColourFields(raw);
assert.equal(JSON.stringify(raw), before);
assert.deepEqual(fields.colors, manifest.colours.map((option) => option.label));
assert.equal(fields.galleryImages.length, originals.length + 3);
const replacedOriginals = originals.map((image) => {
  const option = manifest.colours.find((entry) => entry.id === image.sourceKey);
  return option ? { ...image, imageUrl: option.imageUrl, thumbnailUrl: option.thumbnailUrl, ...(option.previewImageUrl ? { previewImageUrl: option.previewImageUrl } : {}), alt: option.alt, colorId: option.id } : image;
});
assert.deepEqual(fields.galleryImages.slice(0, originals.length), replacedOriginals);
assert.deepEqual(fields.galleryImages.slice(existingColours.length, originals.length), originals.slice(existingColours.length));
assert.deepEqual(fields.galleryImages.slice(-3).map((image) => image.colorId), ["navy-blue", "stainless-steel", "beige"]);
assert.equal(new Set(fields.galleryImages.filter((image) => image.colorId).map((image) => image.colorId)).size, 12);
assert.equal(fields.galleryImages.filter((image) => image.colorId).length, 12);
for (const option of manifest.colours) {
  const photo = fields.galleryImages.find((image) => image.colorId === option.id);
  assert.ok(photo);
  assert.equal(photo.alt, option.alt);
  assert.equal(photo.imageUrl, option.imageUrl);
  assert.equal(photo.thumbnailUrl, option.thumbnailUrl);
  assert.equal(photo.previewImageUrl, option.previewImageUrl);
  assert.equal(getCM04ColourOption(manifest.slug, option.label, manifest.colours).id, option.id);
  assert.equal(getCM04ColourOption(manifest.slug, option.id, manifest.colours).label, option.label);
  assert.equal(cm04SelectedImage(manifest.slug, option.label, raw.imageUrl, fields.colorOptions), option.imageUrl);
}
assert.ok(fields.galleryImages.every(image => !existingColours.some(option => image.imageUrl.startsWith(option.legacyImageUrl))));
assert.deepEqual(getCM04ColourFields({ ...raw, ...fields }), fields, "Normalizing twice must not append duplicate colour images");
const localFields = getCM04ColourFields({ ...raw, galleryImages: [{ imageUrl: manifest.colours[0].imageUrl + "?v=local", sourceKey: "local-lavender" }] });
assert.equal(localFields.galleryImages.length, 12);
assert.deepEqual(localFields.galleryImages[0], { imageUrl: manifest.colours[0].imageUrl, sourceKey: "local-lavender", thumbnailUrl: manifest.colours[0].thumbnailUrl, ...(manifest.colours[0].previewImageUrl ? { previewImageUrl: manifest.colours[0].previewImageUrl } : {}), colorId: "lavender", alt: manifest.colours[0].alt });

const originalMedia = productGalleryMedia(replacedOriginals, raw.videoUrls);
const media = productGalleryMedia(fields.galleryImages, raw.videoUrls);
const mediaUrl = (entry) => entry.type === "image" ? entry.image.imageUrl : entry.url;
assert.deepEqual(media.slice(0, originalMedia.length).map(mediaUrl), originalMedia.map(mediaUrl));
const initial = initialCM04MediaIndex(manifest.slug, media, manifest.defaultColorId);
assert.notEqual(initial, 0);
assert.equal(media[initial].image.colorId, "lavender");
assert.equal(initialCM04MediaIndex("cm03-not-cm04", media, manifest.defaultColorId), 0);
assert.equal(cm04ColourMediaIndex([{ type: "image", image: { alt: "Navy Blue but no verified colour ID", imageUrl: "/unrelated.webp" } }], "navy-blue"), -1);
assert.notEqual(cm04ColourMediaIndex(media, "navy-blue"), cm04ColourMediaIndex(media, "light-blue"));

const empty = getCM04ColourFields({ slug: manifest.slug, galleryImages: [], colorOptions:manifest.colours, defaultColorId:manifest.defaultColorId });
assert.equal(empty.galleryImages.length, 12);
assert.deepEqual(getCM04ColourFields({ ...raw, slug: "12oz-stainless-steel-insulated-coffee-mug-with-handle" }), {});
assert.equal(cm04SelectedImage("12oz-stainless-steel-insulated-coffee-mug-with-handle", "Lavender", "/cm03-original.webp", fields.colorOptions), "/cm03-original.webp");

const catalog = [{ ...raw, ...fields, id: "cm04" }];
for (const option of manifest.colours) {
  const row = rfqRowFromSelection({ productSlug: manifest.slug, selectedOption: "12oz (380ml)", color: option.label, quantity: 50 }, catalog);
  const submission = buildTumblerRfqSubmission({ name: "Test only" }, [row], catalog).submission;
  assert.equal(submission.inquiryItems[0].selectedOption, `12oz (380ml) · ${option.label}`);
  assert.equal(submission.inquiryItems[0].quantity, 50);
  const cartImage = cm04SelectedImage(manifest.slug, option.label, raw.imageUrl, fields.colorOptions);
  assert.equal(cartImage, option.imageUrl);
}
assert.throws(()=>getCM04ColourFields({slug:manifest.slug,galleryImages:[]}),/Sanity colour images are not ready/);
if (process.argv.includes("--require-assets")) {
  const client=createClient({projectId:"12npkiv4",dataset:"production",apiVersion:"2026-10-13",useCdn:false});
  const live=await client.fetch('*[_type=="coffeeProduct" && slug==$slug][0]{defaultColorId,"colorOptions":colorOptions[]{id,"imageUrl":image.asset->url}}',{slug:manifest.slug});
  assert.equal(live?.colorOptions?.length,12,"CM04 colour options must be published in Sanity");
  for(const option of live.colorOptions){
    assert.ok(option.imageUrl?.startsWith("https://cdn.sanity.io/images/12npkiv4/production/"),`Missing native Sanity asset: ${option.id}`);
    const response=await fetch(option.imageUrl+'?w=180&fm=webp&q=95');
    assert.equal(response.status,200,`Sanity image failed: ${option.id}`);
    await response.arrayBuffer();
  }
}
console.log("PASS CM04 CMS colours: 12 CMS asset mappings, legacy gallery positions, selected image/cart/RFQ, no local colour-data fallback; optional live Sanity asset check.");
