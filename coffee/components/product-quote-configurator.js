"use client";
import { T, useSiteTranslation } from "@/coffee/components/tumbler-text";
import { useEffect, useMemo, useState } from "react";
import { useCurrency } from "@/coffee/components/currency-provider";
import { convertFromAud } from "@/coffee/lib/currency";
import { Check, ClipboardPlus, Minus, Plus } from "lucide-react";
import { cleanVariantName, formatUsd, getBasePriceRangeUsd, getVariantPriceUsd } from "@/coffee/lib/product-pricing";
import { useInquiryList } from "@/coffee/components/inquiry-list";
import { splitVariantLabel } from "@/coffee/lib/variant-label";
import { productCode, usesColourSwatches } from "@/coffee/lib/catalog";
import { formatCurrency } from "@/coffee/lib/money";
import { getTumblerDeliveryEstimate } from "@/coffee/lib/tumbler-delivery-estimates";
import { trackTumblerFunnelEvent } from "@/coffee/lib/tumbler-funnel-analytics";
import { cm04ColourSlug, cm04SelectedImage, getCM04ColourOption } from "@/coffee/lib/cm04-colours";
import { colourImageCache } from "@/coffee/lib/colour-image-cache";
import { commercialMarketNote } from "@/coffee/lib/product-commercial-content";
import { sizeWithLid } from "@/coffee/lib/rfq-selection";

export function ProductQuoteConfigurator({ productId, productSlug, productName, imageUrl, fromPriceLabel, fromPriceAud, variants, colors = [], colorOptions = [], defaultColorId, moq, modelCode, deliveredPricing, colourMixingNote, commercialCopy, purchaseContext, onColorChange, getColorImage }) {
    const t = useSiteTranslation(modelCode);
    const { addItem, updateProductSelection } = useInquiryList();
    const { rates, currency, formatAudAmount, formatUsdAmount } = useCurrency();
    const availableColors = useMemo(() => colors || [], [colors]);
    const cm04Options = productSlug === cm04ColourSlug ? colorOptions : [];
    function prepareColour(option) {
        if (option.previewImageUrl && !navigator.connection?.saveData) void colourImageCache.load(option.previewImageUrl, "high").catch(() => {});
    }
    const options = useMemo(() => (variants.length ? variants : [{ name: "Standard", size: "Standard", material: "", wallType: "", moq }]).map((variant, index) => ({
        id: `${index}-${variant.size}`,
        // Older outdoor inquiry lists stored Sanity's row-0, row-1, etc. as numbers.
        inquiryKey: variant._key?.replace(/^row-(\d+)$/, "$1") ?? String(index),
        size: variant.size,
        originalName: variant.name || variant.size,
        label: cleanVariantName(variant),
        priceUsd: getVariantPriceUsd(variant) ?? (typeof fromPriceAud === "number" ? convertFromAud(fromPriceAud, "USD", rates) : undefined),
        minimumOrder: variant.moq > 0 ? variant.moq : moq > 0 ? moq : undefined,
        moq: variant.moq > 0 ? variant.moq : moq > 0 ? moq : 1
    })), [moq, variants, fromPriceAud, rates]);
    const [selectedId, setSelectedId] = useState(options[0]?.id || "");
    const [selectedColor, setSelectedColor] = useState(() => getCM04ColourOption(productSlug, defaultColorId, cm04Options)?.label || availableColors[0] || "");
    function chooseColor(color) {
        setSelectedColor(color);
        onColorChange?.(color);
        const option = getCM04ColourOption(productSlug, color, cm04Options);
        document.dispatchEvent(new CustomEvent("flaskwholesale:product-colour", { detail: { productName, color, ...(option ? { productSlug, colorId: option.id } : {}) } }));
    }
    const selected = options.find((option) => option.id === selectedId) || options[0];
    const model = productCode(productSlug, modelCode);
    const showSwatches = usesColourSwatches(model);
    const delivered = purchaseContext?.kind === "outdoor" ? null : getTumblerDeliveryEstimate(model, { name: selected?.label, size: selected?.size }, currency, deliveredPricing);
    const destinationNote = delivered ? commercialMarketNote(commercialCopy, currency) : null;
    const displayedMinimum = model ? selected?.minimumOrder : moq;
    const [quantity, setQuantity] = useState(() => String(purchaseContext?.referenceQuantity || 1));
    const validQuantity = () => /^\d+$/.test(quantity) && Number.isSafeInteger(Number(quantity)) && Number(quantity) > 0 ? Number(quantity) : 1;
    const selectedQuantity = validQuantity();
    const lid = purchaseContext?.activeLid;
    const selectedOption = selected && sizeWithLid(selected.originalName, lid?.label);
    useEffect(() => {
        if (!selectedOption) return;
        updateProductSelection({ productId, productSlug, productName, selectedOption, quantity: selectedQuantity, color: selectedColor });
    }, [productId, productSlug, productName, selectedOption, selectedQuantity, selectedColor, updateProductSelection]);
    const priceRange = getBasePriceRangeUsd(fromPriceLabel, variants);
    const hasPrice = typeof fromPriceAud === "number" || typeof selected?.priceUsd === "number" || Boolean(fromPriceLabel);
    const basePrice = priceRange
        ? priceRange.min === priceRange.max
            ? formatUsdAmount(priceRange.min)
            : `${formatUsdAmount(priceRange.min)} – ${formatUsdAmount(priceRange.max)}`
        : fromPriceLabel || "Quote";
    const displayPrice = typeof fromPriceAud === "number" ? formatAudAmount(fromPriceAud) : typeof selected?.priceUsd === "number" ? formatUsdAmount(selected.priceUsd) : basePrice;
    function chooseOption(id) {
        setSelectedId(id);
    }
    function askAboutProduct() {
        if (!selected) return;
        document.dispatchEvent(new CustomEvent("flaskwholesale:quote-selection", {
            detail: { productId, productSlug, productName, selectedOption, quantity: String(validQuantity()), color: selectedColor }
        }));
        trackTumblerFunnelEvent("ask_about_product", { product_model: purchaseContext?.kind === "outdoor" ? modelCode : productSlug });
        const form = document.getElementById("rfq-form");
        form?.scrollIntoView({ behavior: "smooth", block: "start" });
        form?.querySelector('input[autocomplete="name"]')?.focus({ preventScroll: true });
    }
    function addToInquiry() {
        if (!selected)
            return;
        addItem({
            id: purchaseContext?.kind === "outdoor" ? [productId, selected.inquiryKey, ...(lid ? [lid.id] : []), selectedColor].join(":") : `${productSlug}::${selected.id}::${selectedColor}`,
            productId,
            productSlug,
            productName,
            imageUrl: getColorImage?.(selectedColor) || cm04SelectedImage(productSlug, selectedColor, imageUrl, cm04Options),
            selectedOption: [purchaseContext?.kind === "outdoor" ? selectedOption : selected.label, selectedColor].filter(Boolean).join(" · "),
            unitPriceUsd: selected.priceUsd,
            unitPriceLabel: selected.priceUsd ? `Unit price ${formatUsd(selected.priceUsd)} / pc` : fromPriceLabel || "Price on request",
            quantity: validQuantity(),
            moq: purchaseContext?.kind === "outdoor" || model === "CM-17" ? selected.minimumOrder : selected.moq,
            ...(purchaseContext?.kind === "outdoor" ? {modelCode,color:selectedColor} : {})
        });
    }
    return (<div id="product-options" className="scroll-mt-20 md:border-t md:border-slate-200 md:pt-6">
      {hasPrice ? <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-400"><T>{"Unit price"}</T></span>
        <span className="text-3xl font-bold tracking-tight text-slate-950">{displayPrice}</span>
        <span className="text-sm text-slate-500">{currency}<T>{purchaseContext?.unitPriceLabel || "· Wholesale base price"}</T></span>
      </div> : <p className="text-2xl font-bold text-slate-950"><T>{"Price on request"}</T></p>}
      {displayedMinimum > 0 ? <p className="mt-2 text-sm text-slate-500"><T>{"Minimum order:"}</T>{" "}{displayedMinimum.toLocaleString("en-US")}{" "}<T>{"units"}</T></p> : null}
      {!(displayedMinimum > 0) && purchaseContext?.minimumOrderNote ? <p className="mt-2 text-sm text-slate-500">{purchaseContext.minimumOrderNote}</p> : null}

      {lid && <fieldset className="mt-5">
        <legend className="text-sm font-bold uppercase tracking-[0.16em] text-slate-900"><T>Lid style</T></legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {purchaseContext.lidOptions.map(option => <button key={option.id} type="button" aria-pressed={lid.id === option.id} onClick={() => setSelectedColor(purchaseContext.chooseLid(option.id, selectedColor))} className={`rounded-full border px-4 py-2 text-sm ${lid.id === option.id ? "border-emerald-800 bg-emerald-50 font-semibold text-emerald-900" : "border-slate-200"}`}>{option.label}</button>)}
        </div>
      </fieldset>}
      {options.length ? (<fieldset className="mt-7">
          <legend className="text-sm font-bold uppercase tracking-[0.16em] text-slate-900"><T>{"Size / style"}</T></legend>
          <div className="mt-3 grid max-h-[25rem] grid-cols-2 gap-2 overflow-y-auto sm:pr-1">
            {options.map((option) => {
                const active = option.id === selected?.id;
                const label = showSwatches || ["12oz-stainless-steel-insulated-milk-mug-with-inner-scale", "280ml-380ml-double-wall-insulated-coffee-tumbler", "second-generation-380ml-510ml-stainless-steel-coffee-tumbler"].includes(productSlug) ? splitVariantLabel(option.label) : {primary:option.label,secondary:""};
                return (<button key={option.id} type="button" aria-pressed={active} onClick={() => chooseOption(option.id)} className={`relative min-h-[5rem] rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 sm:p-4 ${active ? "border-emerald-800 bg-emerald-50/60 shadow-sm" : "border-slate-200 bg-white hover:border-slate-400"}`}>
                  {active ? <Check className="absolute right-3 top-3 text-emerald-800" size={18} aria-hidden="true"/> : null}
                  <span className="block pr-7 text-base font-bold text-slate-950">{label.primary}{label.secondary ? <span className="ml-1 inline-block text-xs font-normal text-slate-500">{label.secondary}</span> : null}</span>
                  <span className="mt-2 flex flex-wrap items-baseline gap-x-1 gap-y-0.5 text-base text-slate-600">
                    {typeof fromPriceAud === "number" || typeof option.priceUsd === "number" || fromPriceLabel ? <span className={showSwatches ? "whitespace-nowrap text-sm font-semibold uppercase tracking-[0.08em] text-slate-500" : "whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400"}><T>{"Unit price"}</T></span> : null}
                    <span className="whitespace-nowrap">{typeof fromPriceAud === "number" ? formatAudAmount(fromPriceAud) : typeof option.priceUsd === "number" ? formatUsdAmount(option.priceUsd) : fromPriceLabel || "Price on request"}</span>
                  </span>
                </button>);
            })}
          </div>
        </fieldset>) : null}

      {availableColors.length ? <fieldset className="mt-6 min-w-0"><legend className="text-sm font-bold uppercase tracking-[0.16em] text-slate-900"><T>{"Colour"}</T></legend><div className="mt-3 flex min-w-0 flex-wrap gap-2">{cm04Options.length ? cm04Options.map((option) => <button key={option.id} type="button" aria-pressed={selectedColor === option.label} onPointerEnter={() => prepareColour(option)} onFocus={() => prepareColour(option)} onPointerDown={() => prepareColour(option)} onClick={() => chooseColor(option.label)} style={{ borderColor: selectedColor === option.label ? "var(--brand)" : "#dce3df", backgroundColor: selectedColor === option.label ? "#fff0e9" : "#fff", color: selectedColor === option.label ? "var(--brand-dark)" : "#17211f" }} className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:ring-offset-2"><span aria-hidden="true" className="size-4 shrink-0 rounded-full border border-black/10" style={{ background: option.id === "stainless-steel" ? "linear-gradient(120deg,#838a8f 0%,#e5e8e9 35%,#a5adb1 60%,#d9dddf 100%)" : option.hex }} /><span>{option.label}</span></button>) : availableColors.map((color) => {
          const swatch = showSwatches && colorOptions.find(option => option.label === color);
          const style = swatch
            ? "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
            : "rounded-full border px-4 py-2 text-sm";
          return <button key={color} type="button" aria-pressed={selectedColor === color} onClick={() => chooseColor(color)} className={`${style} ${selectedColor === color ? "border-emerald-800 bg-emerald-50 font-semibold text-emerald-900" : "border-slate-200"}`}>
            {swatch && <span aria-hidden="true" className="size-4 shrink-0 rounded-full border border-black/15" style={{ background: swatch.hex }} />}
            {swatch ? t(color) : color}
          </button>;
        })}</div></fieldset> : null}

      {model && colourMixingNote ? <p id="tumbler-quantity-note" className="mt-5 text-sm leading-6 text-slate-600"><T>{colourMixingNote}</T></p> : null}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block">
          <span className="mb-2 block text-sm font-bold uppercase tracking-[0.16em] text-slate-900"><T>{"Quantity"}</T></span>
          <span className="flex h-12 w-44 items-center overflow-hidden rounded-xl border border-slate-200 bg-white">
            <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(String(Math.max(1, validQuantity() - 1)))} className="grid h-full w-12 place-items-center text-slate-600 hover:bg-slate-50">
              <Minus size={17}/>
            </button>
            <input aria-label="Quantity" aria-describedby={model ? "tumbler-quantity-note" : undefined} type="number" min="1" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} onBlur={() => setQuantity(String(validQuantity()))} className="min-w-0 flex-1 border-x border-slate-200 py-3 text-center text-xl font-bold outline-none"/>
            <button type="button" aria-label="Increase quantity" onClick={() => setQuantity(String(validQuantity() + 1))} className="grid h-full w-12 place-items-center text-slate-600 hover:bg-slate-50">
              <Plus size={17}/>
            </button>
          </span>
        </label>
        <button type="button" onClick={addToInquiry} className="inline-flex h-12 min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-6 font-bold text-white transition hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 sm:flex-1"><T>{"Add to inquiry"}</T><ClipboardPlus size={18}/>
        </button>
      </div>
      {model ? <button type="button" onClick={askAboutProduct} className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-eucalyptus/30 bg-white px-4 py-2.5 text-sm font-semibold text-eucalyptus transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eucalyptus focus-visible:ring-offset-2"><T>{purchaseContext?.askLabel || "Ask about this cup"}</T></button> : null}
      <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
        {delivered ? t(commercialCopy.deliveredPriceNote).split("**").map((text, index) => index % 2 ? <strong className="font-bold text-ink" key={index}>{text}</strong> : text) : <T>{purchaseContext?.priceNote || commercialCopy.productPriceOnlyNote}</T>}
      </p>
      {delivered ? <section aria-label={t(commercialCopy.seaEstimateLabel)} className="mt-4 rounded-xl border border-eucalyptus/20 bg-cream/60 p-4 text-sm leading-6 text-ink/75">
        <p className="font-semibold text-ink"><T>{delivered.market.title}</T></p>
        <p className="mt-1" aria-live="polite" aria-atomic="true">{selected.label} · <strong className="font-semibold text-ink">{formatCurrency(delivered.low, currency)}–{formatCurrency(delivered.high, currency)} <span className="inline-block"><T>{commercialCopy.seaDeliveredUnitSuffix}</T></span></strong></p>
        {destinationNote ? <p><T>{destinationNote}</T></p> : null}
        <p className="mt-1"><T>{commercialCopy.inclusions}</T></p>
        <p><T>{delivered.market.timing}</T></p>
      </section> : null}
      <div data-mobile-inquiry-bar className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white px-4 pt-3 shadow-[0_-4px_24px_rgba(0,0,0,0.06)] md:hidden" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <a href="#product-options" className="min-w-0 flex-1">
            <span className="block text-sm text-slate-500">{hasPrice ? `Unit price · ${currency}` : "Wholesale quote"}</span>
            <span className="block truncate text-lg font-bold text-slate-950">{hasPrice ? displayPrice : "Price on request"}</span>
            <span className="block truncate text-xs text-slate-500">{[selected?.label, showSwatches ? t(selectedColor) : selectedColor, `${quantity} ${selectedQuantity === 1 ? "unit" : "units"}`].filter(Boolean).join(" · ")}</span>
          </a>
          <button type="button" onClick={addToInquiry} className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-bold text-white"><T>{"Add to inquiry"}</T><ClipboardPlus size={18}/></button>
        </div>
      </div>
    </div>);
}
