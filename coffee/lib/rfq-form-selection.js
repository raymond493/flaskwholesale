import { rfqProductOptions, rfqRowFromSelection } from "./rfq-selection.js";

const emptyRow = () => ({ product: "", option: "", quantity: "1", color: "" });

function configurationRow(selection, products) {
  if (!selection) return undefined;
  // A live configurator/Ask choice is never a submitted-cart source snapshot.
  return rfqRowFromSelection({
    productId: selection.productId,
    productSlug: selection.productSlug,
    productName: selection.productName,
    selectedOption: selection.selectedOption,
    quantity: selection.quantity,
    color: selection.color
  }, products);
}

export function initialRfqSelection(defaultProduct, products, { restoreDraft = false, draftItems = [] } = {}) {
  if (restoreDraft && Array.isArray(draftItems)) {
    const rows = draftItems.map((item) => rfqRowFromSelection(item, products)).filter(Boolean);
    if (rows.length) return { source: "cart", rows };
  }
  const row = defaultProduct ? configurationRow({
    productId: defaultProduct.id,
    productSlug: defaultProduct.slug,
    productName: defaultProduct.name,
    selectedOption: rfqProductOptions(defaultProduct)[0],
    quantity: 1,
    color: defaultProduct.colors?.[0] || ""
  }, products) : undefined;
  return { source: "auto", rows: [row || emptyRow()] };
}

export function syncRfqConfiguration(current, selection, productSlug, products, blocked = false) {
  if (blocked || !productSlug || selection?.productSlug !== productSlug || !["auto", "ask"].includes(current.source)) return current;
  const row = configurationRow(selection, products);
  if (!row || JSON.stringify(current.rows) === JSON.stringify([row])) return current;
  return { source: current.source, rows: [row] };
}

export function applyExplicitRfqSelection(current, selection, products, blocked = false) {
  if (blocked) return current;
  const row = configurationRow(selection, products);
  return row ? { source: "ask", rows: [row] } : current;
}

export function editRfqSelection(current, update) {
  return { source: "manual", rows: typeof update === "function" ? update(current.rows) : update };
}
