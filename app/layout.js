import { SiteLanguageProvider } from "@/components/site-language";
import "@/src/styles.css";
import "@/src/content.css";
import "@/src/recent-work.css";
import { CurrencyProvider } from "@/coffee/components/currency-provider";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { site } from "@/lib/site";
import { getProductLanguageContent } from "@/lib/product-content";
import { getInquiryCatalog, isOutdoorLocalPreview } from "@/lib/outdoor-products";
import { InquiryListProvider } from "@/coffee/components/inquiry-list";
import { TumblerAttributionCapture } from "@/coffee/components/inquiry-attribution";
import "./coffee-mug/coffee.css";

export const metadata = {
  metadataBase: new URL(site.origin),
  title: { default: "FlaskWholesale", template: "%s | FlaskWholesale" },
  description: "Custom stainless steel bottles, tumblers, mugs, shakers, jugs and can coolers with OEM, private-label and low-MOQ support.",
  icons: { icon: [{url:"/brand/flaskwholesale-favicon-v1.png",sizes:"32x32",type:"image/png"},{url:"/brand/flaskwholesale-icon-v1.png",sizes:"192x192",type:"image/png"}], apple: [{url:"/brand/flaskwholesale-apple-v1.png",sizes:"180x180",type:"image/png"}] },
};

export default async function RootLayout({ children }) {
  const productContent = await getProductLanguageContent();
  const catalog = await getInquiryCatalog();
  return <html lang="en"><body><GoogleAnalytics /><TumblerAttributionCapture /><SiteLanguageProvider productContent={productContent}><CurrencyProvider><InquiryListProvider availableSlugs={catalog.map(p => p.slug)}><Header />{await isOutdoorLocalPreview() ? <p className="local-preview-banner">LOCAL PREVIEW · Email inquiries are simulated. GA4 is disabled on this host.</p> : null}<main>{children}</main><Footer /></InquiryListProvider></CurrencyProvider></SiteLanguageProvider></body></html>;
}
