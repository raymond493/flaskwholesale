// Availability is approved and maintained per SKU in Sanity.
export function supportedTumblerLogoMethods(product) {
  if (!/^CM-\d{2}$/.test(product.modelCode || "")) return [];
  const approved = new Set(product.logoMethods || []);
  return [
    { id: "uv", label: "UV printing", href: "/coffee-mug/customization/uv-printing", supported: approved.has("uv") },
    { id: "laser", label: "Laser engraving", href: "/coffee-mug/customization/laser-logo-engraving", supported: approved.has("laser") },
  ].filter((method) => method.supported);
}
