import { RfqForm } from "@/coffee/components/rfq-form";
import { getInquiryCatalog as getProductOptions } from "@/lib/outdoor-products";
export const revalidate = 3600;
export const metadata = {title:"Coffee Mug Wholesale Quote",robots:{index:false,follow:true}};
export default async function QuotePage({searchParams}) {const query=await searchParams;const restoreInquiryDraft=query?.source==="inquiry-list";return <section className="mx-auto max-w-4xl px-4 py-12"><RfqForm key={restoreInquiryDraft ? "inquiry-list" : "general"} products={await getProductOptions()} restoreInquiryDraft={restoreInquiryDraft}/></section>;}
