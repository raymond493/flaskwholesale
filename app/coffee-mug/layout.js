import "./coffee.css";
import { InquiryListProvider, InquiryListButton } from "@/coffee/components/inquiry-list";
import Link from "next/link";
import { getProductSlugs } from "@/coffee/lib/products";
import { TumblerAttributionCapture } from "@/coffee/components/inquiry-attribution";
export default async function CoffeeLayout({children}) {
  return <div className="coffee-site"><TumblerAttributionCapture /><InquiryListProvider availableSlugs={await getProductSlugs()}><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2"><Link href="/coffee-mug" className="font-semibold text-emerald-800">Coffee Mug</Link><div className="flex items-center gap-3"><InquiryListButton /></div></div>{children}</InquiryListProvider></div>;
}
