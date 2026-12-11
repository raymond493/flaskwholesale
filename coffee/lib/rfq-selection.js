import { cleanVariantName } from "./product-pricing.js";
import { productCode } from "./catalog.js";

export function sizeWithLid(size, lid) {
  return lid ? `${size} / ${lid}` : size;
}

export function rfqProductOptions(product) {
  const sizes = [...new Set((product?.variants || []).map((variant) => cleanVariantName({ ...variant, name: variant.name || variant.size || "" })).filter(Boolean))];
  return product?.lidOptions?.length ? sizes.flatMap(size => product.lidOptions.map(lid => sizeWithLid(size, lid.label))) : sizes;
}

function normalizedOption(value) {
  const [option, ...colours] = String(value || "").split(" · ");
  return [cleanVariantName({ name: option, size: option }), ...colours].filter(Boolean).join(" · ");
}
function itemOption(item) {
  const parts=String(item.selectedOption||"").split(" · ");
  if(item.color&&!parts.slice(1).includes(item.color))parts.push(item.color);
  return normalizedOption(parts.filter(Boolean).join(" · "));
}

export function rfqRowFromSelection(selection, products) {
  const product = products.find((item) => item.id === selection.productId || item.slug === selection.productSlug || item.name === selection.productName);
  if (!product) return undefined;
  const options = rfqProductOptions(product);
  const currentOption = String(selection.selectedOption || "").trim();
  const [optionPart, ...colourParts] = currentOption.split(" · ");
  const optionLabel = cleanVariantName({ name: optionPart, size: optionPart });
  const matchedOption = options.find((option) => optionLabel === option);
  const colourSuffix = colourParts.join(" · ");
  const option = matchedOption || currentOption || (options.length === 1 ? options[0] : "");
  const color = String(selection.color || colourSuffix || "");
  const sourceItem = typeof selection.id === "string" && Number.isSafeInteger(Number(selection.quantity)) && Number(selection.quantity) > 0 ? {
    id: selection.id,
    productSlug: product.slug,
    selectedOption: normalizedOption([option, color].filter(Boolean).join(" · ")),
    quantity: Number(selection.quantity)
  } : undefined;
  return {
    product: product.id,
    option,
    color,
    quantity: String(selection.quantity ?? 1),
    ...(sourceItem ? { sourceItem } : {})
  };
}

// Use one snapshot for email, WhatsApp and receipts so rows cannot silently disappear.
export function buildTumblerRfqSubmission(form, rows, products) {
  const items = rows.filter((row) => row.product).map((row, index) => {
    const product = products.find((item) => item.id === row.product);
    const options = rfqProductOptions(product);
    const option = row.option || (options.length === 1 ? options[0] : "");
    const selectedOption = [option, row.color].filter(Boolean).join(" · ");
    const sourceItem = row.sourceItem && product && row.sourceItem.productSlug === product.slug && row.sourceItem.selectedOption === normalizedOption(selectedOption) ? row.sourceItem : undefined;
    return {
      id: `rfq-${index}`,
      productId: product?.id,
      productSlug: product?.slug,
      productName: product?.name,
      modelCode: product ? productCode(product) : undefined,
      selectedOption,
      quantity: String(row.quantity ?? "").trim() ? Number(row.quantity) : 1,
      ...(sourceItem ? { sourceItem } : {})
    };
  });
  if (items.some((item) => !item.productSlug || !Number.isSafeInteger(item.quantity) || item.quantity < 1)) {
    return { ok: false, error: "Enter a whole-number quantity above zero for selected products." };
  }
  return { ok: true, submission: {
    ...form,
    inquiryItems: items,
    productName: items.length === 1 ? items[0].productName : items.length ? "Multiple drinkware products" : "General inquiry",
    productSlug: items.length === 1 ? items[0].productSlug : "",
    quantity: items.length ? String(items.reduce((total, item) => total + item.quantity, 0)) : "",
    generalInquiry: !items.length
  } };
}

// Only deduct the cart snapshot that actually supplied a submitted row. A direct
// Ask selection has no source snapshot and cannot remove an unrelated draft.
export function remainingInquiryItems(currentItems, submittedItems) {
  return currentItems.flatMap((item) => {
    const matching = submittedItems.filter((submitted) => {
      const source = submitted.sourceItem;
      return source && source.id === item.id && source.productSlug === item.productSlug &&
        source.selectedOption === itemOption(item) &&
        submitted.productSlug === source.productSlug && normalizedOption(submitted.selectedOption) === source.selectedOption;
    });
    if (!matching.length) return [item];
    // The same source row may have been duplicated while editing. Never deduct
    // more than that original snapshot, or units added after it was captured.
    const sentQuantity = matching.reduce((total, submitted) => total + submitted.quantity, 0);
    const sourceQuantity = Math.max(...matching.map((submitted) => submitted.sourceItem.quantity));
    const remaining = item.quantity - Math.min(sentQuantity, sourceQuantity);
    return remaining > 0 ? [{ ...item, quantity: remaining }] : [];
  });
}

export function tumblerSelectionSummary(items) {
  return items.map((item) => [productCode(item.productSlug, item.modelCode), item.selectedOption, `${item.quantity} ${item.quantity === 1 ? "unit" : "units"}`].filter(Boolean).join(" · "));
}
