import { RfqForm } from "@/coffee/components/rfq-form";
import { getInquiryCatalog } from "@/lib/outdoor-products";
export const metadata = { title: "Drinkware Wholesale Quote", robots: { index: false, follow: true } };
export default async function OutdoorQuotePage({ searchParams }) { const query = await searchParams; return <section className="container outdoor-quote"><RfqForm products={await getInquiryCatalog()} restoreInquiryDraft={query?.source === "inquiry-list"} category="drinkware" /></section>; }
