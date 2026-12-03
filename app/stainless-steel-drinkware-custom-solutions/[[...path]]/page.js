import { notFound } from "next/navigation";
import ContentPage from "@/components/ContentPage";
import { getSitePage } from "@/lib/sanity";
import { canonicalMetadata } from "@/lib/seo";

export const revalidate = 3600;
export const dynamicParams = true;
export async function generateStaticParams() { return []; }

function pagePath(parts) { return `/stainless-steel-drinkware-custom-solutions${parts?.length ? `/${parts.join("/")}` : ""}`; }

export async function generateMetadata({ params }) { const { path } = await params; const page = await getSitePage(pagePath(path)); return page ? { title: page.title, description: page.summary, ...canonicalMetadata(pagePath(path)) } : {}; }
export default async function MigratedSolutionPage({ params }) { const { path } = await params; const page = await getSitePage(pagePath(path)); if (!page) notFound(); return <ContentPage page={page} eyebrow="Custom solution" />; }
