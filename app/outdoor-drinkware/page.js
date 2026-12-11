import { getOutdoorProducts } from "@/lib/outdoor-products";
import { OutdoorRange } from "@/coffee/components/outdoor-range";
import { getOutdoorProjects } from "@/lib/outdoor-projects";
import OutdoorProjects from "@/components/OutdoorProjects";
export const metadata = { title: "Wholesale Outdoor Bottles & Travel Tumblers", description: "Compare outdoor bottle and travel tumbler sizes, lid styles and colours. Build one bulk inquiry for your logo, packaging and delivery requirements.", alternates: { canonical: "/outdoor-drinkware" } };
export default async function OutdoorPage() {
  const [products, projects] = await Promise.all([getOutdoorProducts(), getOutdoorProjects()]);
  return <OutdoorRange products={products} recentWork={<OutdoorProjects projects={projects}/>}/>;
}
