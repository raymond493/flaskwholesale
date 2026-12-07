import { notFound } from "next/navigation";
import Link from "next/link";
import { getOutdoorProducts } from "@/lib/outdoor-products";
import { OutdoorProduct } from "@/coffee/components/outdoor-range";
export async function generateMetadata({ params }) { const {slug} = await params; const p = (await getOutdoorProducts()).find(p => p.slug === slug); return { title: p ? `${p.modelCode} · ${p.name}` : "Outdoor product", description: p?.description, alternates: { canonical: `/outdoor-drinkware/${slug}` } }; }
export default async function OutdoorProductPage({ params }) { const {slug} = await params; const products = await getOutdoorProducts(); const product = products.find(p => p.slug === slug); if (!product) notFound(); return <div className="container outdoor-product"><Link className="text-link" href="/outdoor-drinkware">← Outdoor Drinkware</Link><OutdoorProduct product={product} products={products} /></div>; }
