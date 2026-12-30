import { T } from "@/coffee/components/tumbler-text";
import { LocalizedProductText } from "@/components/localized-product-text";
import { TumblerProjects } from "@/coffee/components/tumbler-projects";
import { notFound } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, LockKeyhole, Paintbrush, Truck } from "lucide-react";
import { ProductCard } from "@/coffee/components/product-card";
import { ProductGallery } from "@/coffee/components/product-gallery";
import { ProductDetailTabs } from "@/coffee/components/product-detail-tabs";
import { AddSampleButton } from "@/coffee/components/sample-cart";
import { RfqForm } from "@/coffee/components/rfq-form";
import { ProductQuoteConfigurator } from "@/coffee/components/product-quote-configurator";
import { getProductBySlug, getProductOptions, getProductSlugs, getRelatedProducts } from "@/coffee/lib/products";
import { catalogCategory, displayProductName, packagingCategories, productCode, usesColourSwatches } from "@/coffee/lib/catalog";
import { buildCoffeeProductJsonLd } from "@/coffee/lib/product-structured-data";
import { site } from "@/lib/site";
import { getProductContent } from "@/lib/product-content";
import { getProductCommercialContent } from "@/coffee/lib/product-commercial-content";
import { TumblerLogoLinks } from "@/coffee/components/tumbler-logo-links";
import { applyCmPurchasePreview } from "@/lib/cm-purchase-preview";
const productBenefitIcons = { artwork: Paintbrush, quote: LockKeyhole, delivery: Truck };
// Default auto preserves production SSG/ISR and permits request-scoped local
// preview headers; force-static replaces those headers with an empty store.
export const revalidate = 3600;
export const dynamicParams = true;
const PREBUILT_PRODUCT_LIMIT = 30;
export async function generateStaticParams() {
    const slugs = await getProductSlugs();
    return slugs.slice(0, PREBUILT_PRODUCT_LIMIT).map((slug) => ({ slug }));
}
export async function generateMetadata({ params }) {
    const { slug } = await params;
    const product = await getProductBySlug(slug);
    return {
        title: product ? `${productCode(product) ? `${productCode(product)} · ` : ""}${product.name}` : "Custom Product",
        description: product?.shortDescription || product?.description,
        alternates: {canonical: `/coffee-mug/${slug}`}
    };
}
export default async function ProductPage({ params }) {
    const { slug } = await params;
    const product = await getProductBySlug(slug);
    const products = await getProductOptions();
    if (!product) {
        notFound();
    }
    const commercialCopy = getProductCommercialContent(product, await applyCmPurchasePreview(await getProductContent()));
    const galleryImages = product.galleryImages?.length ? product.galleryImages : [{ imageUrl: product.imageUrl, alt: product.name }];
    const relatedProducts = await getRelatedProducts(product);
    const category = catalogCategory(product);
    const code = productCode(product);
    const showSwatches = usesColourSwatches(code);
    const showMaterial = !showSwatches || product.variants.some(variant => variant.material?.trim());
    const categoryLabel = category === "insulated-tumblers" ? "Coffee Mug" : packagingCategories.find((entry) => entry.slug === category)?.label || "Products";
    const hasSpecificVariants = product.variants.some((variant) => variant.material !== "Food-grade paper or plastic" || variant.wallType !== "Custom");
    const productJsonLd = buildCoffeeProductJsonLd(product, galleryImages, site.origin, code);
    return (<main className="pb-24 md:pb-0">
      {productJsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c") }}/> : null}
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 pt-4 text-xs text-slate-500 sm:px-6 sm:pt-6 sm:text-sm lg:px-8">
          <Link href="/" prefetch={false}>Home</Link> <span aria-hidden="true">/</span> <Link href="/coffee-mug" prefetch={false}>{categoryLabel}</Link> <span aria-hidden="true">/</span> <span className="text-slate-800 sm:hidden">{code || "Product"}</span><span className="hidden text-slate-800 sm:inline">{showSwatches ? <LocalizedProductText code={code} field="title">{displayProductName(product.name)}</LocalizedProductText> : displayProductName(product.name)}</span>
        </div>
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 py-4 sm:gap-8 sm:px-6 sm:py-10 md:grid-cols-2 md:grid-rows-[auto_1fr] md:items-start lg:px-8">
          <div className="min-w-0 md:col-start-2 md:row-start-1">
            <p className="hidden text-sm font-bold uppercase tracking-[0.2em] text-eucalyptus md:block">{showSwatches ? <T modelCode={code}>{product.eyebrow}</T> : product.eyebrow}</p>
            <h1 className="font-serif text-2xl leading-tight sm:text-4xl md:mt-3">
              {code ? `${code} ` : ""}<LocalizedProductText code={code} field="title">{displayProductName(product.name)}</LocalizedProductText>
            </h1>
            <TumblerLogoLinks product={product} uvNote={commercialCopy.uvSidesPriceNote} />
            <p className="mt-4 hidden whitespace-pre-line text-lg text-ink/75 md:block"><T>{product.shortDescription || product.description}</T></p>
          </div>
          <div className="min-w-0 md:col-start-1 md:row-span-2 md:row-start-1">
            <ProductGallery key={product.slug} images={galleryImages} videoUrls={product.videoUrls} videoPosterUrl={product.videoPosterUrl} productName={product.name} productSlug={product.slug} defaultColorId={product.defaultColorId} colorOptions={product.colorOptions}/>
            <p className="mt-4 whitespace-pre-line text-sm leading-6 text-ink/75 md:hidden"><T>{product.shortDescription || product.description}</T></p>
          </div>
          <div className="flex min-w-0 flex-col md:col-start-2 md:row-start-2">
              <ProductQuoteConfigurator key={product.slug} productId={product.id} productSlug={product.slug} productName={product.name} imageUrl={product.imageUrl} fromPriceLabel={product.fromPriceLabel} fromPriceAud={product.fromPriceAud} variants={product.variants} colors={product.colors} colorOptions={product.colorOptions} defaultColorId={product.defaultColorId} moq={product.moq} modelCode={product.modelCode} deliveredPricing={product.deliveredPricing} colourMixingNote={product.colourMixingNote} commercialCopy={commercialCopy}/>
            <div className="mt-6 flex flex-wrap gap-3">
              {product.sample ? <AddSampleButton product={product}/> : null}
              {typeof product.fromPriceAud === "number" ? <Link href="#quote" className="rounded-full bg-eucalyptus px-5 py-3 font-semibold text-white">Request custom quote</Link> : null}
            </div>
            <div className="mt-6 grid gap-3 border-t border-slate-200 pt-6 sm:grid-cols-3">
              {commercialCopy.productBenefits.map(benefit => <Trust key={benefit._key || benefit.icon} icon={productBenefitIcons[benefit.icon]} label={benefit.label}/>)}
            </div>
          </div>
        </div>
      </section>

      <ProductDetailTabs modelCode={code} specificationsText={product.specificationsText} faqText={product.faqText} detailText={product.detailText}/>

      <section className={`mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:px-8 ${hasSpecificVariants ? "md:grid-cols-[0.9fr_1.1fr]" : ""}`}>
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">{showSwatches ? <T>Why brands choose it</T> : "Why brands choose it"}</h2>
          <div className="mt-4 grid gap-3">
            {product.features.map((feature) => (<div key={feature} className="flex items-center gap-3 rounded-md bg-white p-4 shadow-sm">
                <CheckCircle2 className="text-eucalyptus" size={20}/>
                <span className="font-semibold"><T>{feature}</T></span>
              </div>))}
          </div>
        </div>
        {hasSpecificVariants ? <div className="min-w-0 rounded-lg bg-white p-5 shadow-sm">
          <h2 className="text-2xl font-bold">{showSwatches ? <T>Available specs</T> : "Available specs"}</h2>
          <div className="mt-4 max-w-full overflow-x-auto">
            <table className={showSwatches ? "w-full text-left text-sm" : "w-full min-w-[560px] text-left text-sm"}>
              <thead className="bg-cream">
                <tr>
                  <th className="p-3">{showSwatches ? <T>Size</T> : "Size"}</th>
                  <th className="p-3">{showSwatches ? <T>Wall type</T> : "Wall type"}</th>
                  {showMaterial && <th className="p-3">{showSwatches ? <T>Material</T> : "Material"}</th>}
                  {product.moq > 0 ? <th className="p-3">MOQ</th> : null}
                </tr>
              </thead>
              <tbody>
                {product.variants.map((variant) => (<tr key={`${variant.name}-${variant.wallType}`} className="border-b border-black/10">
                    <td className="p-3 font-semibold"><T>{variant.size}</T></td>
                    <td className="p-3"><T modelCode={code}>{variant.wallType}</T></td>
                    {showMaterial && <td className="p-3"><T>{variant.material}</T></td>}
                    {product.moq > 0 ? <td className="p-3">{variant.moq.toLocaleString("en-AU")}</td> : null}
                  </tr>))}
              </tbody>
            </table>
          </div>
        </div> : null}
      </section>

      {showSwatches && <TumblerProjects model={code} />}
      <section id="quote" className="bg-white py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <RfqForm key={product.slug} products={products} defaultProduct={product}/>
        </div>
      </section>

      {relatedProducts.length ? (<section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold">You may also like</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {relatedProducts.map((entry) => <ProductCard key={entry.id} product={entry}/>)}
          </div>
        </section>) : null}
      {!showSwatches && <TumblerProjects model={code} />}
    </main>);
}
function Trust({ icon: Icon, label }) {
    return <div className="flex items-center gap-2 text-sm font-semibold text-slate-600"><Icon size={18} className="text-emerald-700"/><T>{label}</T></div>;
}
