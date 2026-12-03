import ProductCatalog from "./ProductCatalog";
import {RecentWorkBar} from "@/components/RecentWork";
import { canonicalMetadata } from "@/lib/seo";

export const metadata = { title: "Wholesale Stainless Steel Drinkware", description: "Browse 100 stainless steel drinkware styles for wholesale, OEM, private label and custom branding.", ...canonicalMetadata("/products") };
export const revalidate = 3600;

export default function ProductsPage() {
  return <><RecentWorkBar /><ProductCatalog /></>;
}
