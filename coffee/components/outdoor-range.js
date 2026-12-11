"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useCurrency } from "./currency-provider";
import { RfqForm } from "./rfq-form";
import { ProductGallery } from "./product-gallery";
import { ProductDetailTabs } from "./product-detail-tabs";
import { ProductQuoteConfigurator } from "./product-quote-configurator";

export function OutdoorRange({ products, recentWork }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const shown = products.filter(p => (filter === "all" || (filter === "tumblers") === /tumbler/i.test(p.name)) && `${p.name} ${p.modelCode} ${p.variants.map(v => v.size).join(" ")}`.toLowerCase().includes(query.toLowerCase()));
  const hero = products.find(p => /tumbler/i.test(p.name)) || products[0];
  return <>
    <section className="outdoor-hero"><div className="container outdoor-hero-grid"><div><p className="outdoor-eyebrow">FLASKWHOLESALE · OUTDOOR</p><h1>Wholesale outdoor bottles<br/>& travel tumblers.</h1><p>Compare capacities, lid styles and colours. Choose your options and bring the full range together in one wholesale inquiry.</p><div className="outdoor-actions"><a className="button" href="#outdoor-products">Explore the range <span aria-hidden="true">↗</span></a><a className="outdoor-secondary" href="#quote">Request a custom quote</a></div><p className="outdoor-hero-note">Product prices shown separately from shipping and customization.</p></div>{hero ? <Link href={`/outdoor-drinkware/${hero.slug}`} className="outdoor-hero-photo"><img src={hero.imageUrl} alt={`${hero.modelCode} ${hero.name}`} fetchPriority="high"/><span>{hero.modelCode} · {hero.name}</span></Link> : null}</div></section>
    <section className="outdoor-buying-strip"><div className="container"><span>Size & lid options</span><span>Colours shown by model</span><span>Logo & packaging enquiries</span><span>One list, multiple products</span></div></section>
    <section id="outdoor-products" className="container outdoor-catalog"><div className="outdoor-section-head"><div><p className="outdoor-eyebrow">THE OUTDOOR COLLECTION</p><h2>Choose your next daily essential.</h2><p>MOQ, colour availability and delivery terms are confirmed with your quote.</p></div><Link className="text-link" href="/coffee-mug">Explore coffee tumblers →</Link></div><div className="outdoor-filters"><div aria-label="Filter outdoor products">{[["all","All styles"],["bottles","Bottles"],["tumblers","Travel tumblers"]].map(([value,label])=><button type="button" key={value} aria-pressed={filter===value} onClick={()=>setFilter(value)}>{label}</button>)}</div><input type="search" aria-label="Search outdoor products" placeholder="Search model or capacity" value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="outdoor-grid">{shown.map(p=><OutdoorCard product={p} key={p.id}/>)}</div>{!products.length ? <p className="outdoor-empty">The outdoor range is being prepared. <Link href="/contact-us">Tell us what you need.</Link></p> : !shown.length ? <p className="outdoor-empty">No matching styles. Try another model or capacity.</p> : null}</section>
    {recentWork}
    <section className="outdoor-customization"><div className="container"><p className="outdoor-eyebrow">MAKE IT YOURS</p><h2>Start with the product.<br/>Build the details around your brand.</h2><div className="outdoor-custom-grid"><Link href="/coffee-mug/customization/laser-logo-engraving"><b>01 / Logo</b><h3>A mark that feels like yours.</h3><p>Share your artwork and placement. We’ll confirm suitable options for the model.</p></Link><Link href="/stainless-steel-drinkware-custom-solutions/custom-color"><b>02 / Colour</b><h3>Find your colour direction.</h3><p>Shown colours are a starting point. Availability is confirmed for your size and order.</p></Link><Link href="/coffee-mug/customization/custom-packaging"><b>03 / Packaging</b><h3>Plan how it arrives.</h3><p>Include your packaging and delivery requirements in the same inquiry.</p></Link></div></div></section>
    <section id="quote" className="container outdoor-quote"><RfqForm products={products} category="outdoor" /></section>
  </>;
}
function OutdoorCard({ product }) {
  const { formatUsdAmount } = useCurrency();
  const prices = product.variants.map(v => v.priceUsd).filter(value => typeof value === "number");
  const capacities = [...new Set(product.variants.map(v => v.size || v.name).filter(Boolean))];
  const href = `/outdoor-drinkware/${product.slug}`;
  return <article className="outdoor-card">
    <Link href={href} prefetch={false} className="outdoor-card-image"><img src={product.imageUrl} alt={`${product.modelCode} ${product.name}`} loading="lazy"/></Link>
    <div className="outdoor-card-body">
      <p className="outdoor-model">{product.modelCode}</p>
      <h3><Link href={href} prefetch={false}>{product.name}</Link></h3>
      <div className="outdoor-card-capacities">{capacities.map(capacity => <span key={capacity}>{capacity}</span>)}</div>
      <p className="outdoor-card-price">{prices.length ? <><strong>{formatUsdAmount(Math.min(...prices))}{Math.max(...prices) !== Math.min(...prices) ? ` – ${formatUsdAmount(Math.max(...prices))}` : ""}</strong> <small>/ unit{product.priceReferenceQuantity > 0 ? ` at ${product.priceReferenceQuantity} units` : ""}</small></> : "Price on request"}</p>
      <p className="outdoor-card-note">Product only · {product.colors.length} colours</p>
      <Link className="outdoor-details" href={href} prefetch={false}>View Details <span aria-hidden="true">↗</span></Link>
    </div>
  </article>;
}

export function OutdoorProduct({ product, products }) {
  const [colourSelection, setColourSelection] = useState(null);
  const [lidId, setLidId] = useState(product.lidOptions?.[0]?.id);
  const activeLid = product.lidOptions?.find(lid => lid.id === lidId);
  const options = product.colorOptions || [];
  const visibleOptions = activeLid ? options.filter(option => option.lidId === activeLid.id) : options;
  const selectedColor = colourSelection?.color || "";
  const currentPhoto = visibleOptions.find(option => option.label === selectedColor);
  const colorImage = color => visibleOptions.find(option => option.label === color)?.imageUrl;
  function chooseLid(id, colour) {
    const photos = options.filter(option => option.lidId === id);
    const next = photos.find(option => option.label === colour) || photos[0];
    setLidId(id);
    setColourSelection(previous => ({color:next?.label || "", revision:(previous?.revision || 0)+1}));
    return next?.label || "";
  }
  const galleryImages = useMemo(() => {
    const images = [...(product.galleryImages || [])];
    const contains = url => images.some(image => image.imageUrl?.split("?")[0] === url?.split("?")[0]);
    if (!contains(product.imageUrl)) images.unshift({ imageUrl: product.imageUrl, alt: product.name });
    // Keep the explanatory photos in order. Add the chosen colour on demand.
    const additional = activeLid ? (currentPhoto ? [currentPhoto] : []) : product.colorOptions || [];
    for (const option of additional) {
      if (option.imageUrl && !contains(option.imageUrl)) images.push({ imageUrl: option.imageUrl, alt: `${option.label} ${product.modelCode} ${product.name}` });
    }
    return images;
  }, [product, activeLid, currentPhoto]);
  const selectedImage = selectedColor ? colorImage(selectedColor) || product.imageUrl : undefined;
  return <>
    <div className="outdoor-detail-grid" data-outdoor-model={product.modelCode}>
      <header className="outdoor-product-heading"><p className="outdoor-eyebrow">{product.modelCode} · OUTDOOR DRINKWARE</p><h1>{product.name}</h1></header>
      <div className="outdoor-gallery">
        <ProductGallery key={product.slug} images={galleryImages} videoUrls={product.videoUrls} videoPosterUrl={product.videoPosterUrl} productName={product.name} productSlug={product.slug} selectedImageUrl={selectedImage} imageSelectionKey={colourSelection?.revision} controlledColourSelection/>
        {activeLid && currentPhoto?.overview ? <p className="outdoor-colour-photo-note">{selectedColor} is shown in the {activeLid.label.toLowerCase()} colour chart.</p> : selectedColor && !colorImage(selectedColor) ? <p className="outdoor-colour-photo-note">An individual photo is not available for {selectedColor}. The product overview is shown.</p> : null}
      </div>
      <div className="outdoor-product-options">
        <p className="outdoor-description">{product.description}</p>
        <ProductQuoteConfigurator key={product.slug} productId={product.id} productSlug={product.slug} productName={product.name} imageUrl={product.imageUrl} variants={product.variants} colors={activeLid ? visibleOptions.map(option => option.label) : product.colors} colorOptions={visibleOptions} moq={product.moq} modelCode={product.modelCode} onColorChange={color => setColourSelection(previous => ({color,revision:(previous?.revision || 0)+1}))} getColorImage={color => colorImage(color) || product.imageUrl} purchaseContext={{
          kind: "outdoor",
          activeLid, lidOptions: product.lidOptions, chooseLid,
          referenceQuantity: product.priceReferenceQuantity,
          unitPriceLabel: product.priceReferenceQuantity > 0 ? `· Product only at ${product.priceReferenceQuantity} units` : "· Product only",
          priceNote: "Shipping & customization quoted separately.",
          minimumOrderNote: "Minimum order confirmed with your quote.",
          askLabel: /tumbler/i.test(product.name) ? "Ask about this tumbler" : "Ask about this bottle",
        }}/>
        <ul className="outdoor-features">{product.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
      </div>
    </div>
    <div className="outdoor-product-tabs"><ProductDetailTabs specificationsText={product.specificationsText} faqText={product.faqText} detailText={product.detailText}/></div>
    <section id="quote" className="outdoor-quote"><RfqForm products={products} defaultProduct={product} category="outdoor"/></section>
  </>;
}
