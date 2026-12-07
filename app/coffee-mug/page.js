import { InsulatedTumblersView } from "@/coffee/components/insulated-tumblers-view";
import { getProductsByCollection, getInsulatedTumblerCustomization } from "@/coffee/lib/products";
import { getTumblerCollectionCopy } from "@/lib/product-content";
export const revalidate = 3600;
export async function generateMetadata() {
  const copy = await getTumblerCollectionCopy();
  return {title:copy.metaTitle,description:copy.metaDescription,alternates:{canonical:"/coffee-mug"}};
}
export default async function CoffeeMugPage() {
  const [products,customization,copy]=await Promise.all([getProductsByCollection(),getInsulatedTumblerCustomization(),getTumblerCollectionCopy()]);
  return <InsulatedTumblersView products={products} customization={customization} copy={copy}/>;
}
