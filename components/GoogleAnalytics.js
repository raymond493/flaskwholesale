"use client";
import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { productCode } from "@/coffee/lib/catalog";
import { analyticsContext, analyticsPage, analyticsReferrer, productionAnalyticsHost, trackAnalyticsEvent } from "@/lib/analytics";
import { captureCurrentTumblerAttribution } from "@/coffee/lib/inquiry-attribution";

const measurementId = "G-8F6QJSYSNT";
export default function GoogleAnalytics() {
  return <Suspense fallback={null}><Analytics /></Suspense>;
}
function Analytics() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const previous = useRef(null);
  useEffect(() => {
    if (!productionAnalyticsHost(window) || !analyticsPage(window.location.href)) return;
    captureCurrentTumblerAttribution();
    if (!window.gtag) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", measurementId, {send_page_view:false, ...analyticsContext(window)});
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
      document.head.appendChild(script);
    }
    const onClick = (event) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (link && /^(https?:)?\/\/(wa\.me|api\.whatsapp\.com)\//i.test(link.href)) trackAnalyticsEvent("whatsapp_click", { method: "whatsapp" });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [pathname]);
  useEffect(() => {
    if (!pathname || !productionAnalyticsHost(window)) return;
    captureCurrentTumblerAttribution();
    const safePage = analyticsPage(location.origin + pathname);
    if (!safePage) return;
    const currentPath = new URL(safePage).origin + new URL(safePage).pathname;
    if (previous.current === currentPath) return;
    window.__flaskAnalyticsPage = { referrer: analyticsReferrer(previous.current || document.referrer) };
    previous.current = currentPath;
    const slug = pathname.startsWith("/coffee-mug/") ? pathname.split("/")[2] : "";
    const outdoorModel = document.querySelector("[data-outdoor-model]")?.getAttribute("data-outdoor-model");
    const code = productCode(slug) || (pathname.startsWith("/outdoor-drinkware/") && /^OB-\d{2}$/.test(outdoorModel || "") ? outdoorModel : undefined);
    const title = code && !document.title.startsWith(code) ? `${code} · ${document.title}` : document.title;
    trackAnalyticsEvent("page_view", {page_title:title, ...(code ? {product_model:code} : {})});
    if (code) trackAnalyticsEvent("view_item", {items:[{item_id:code,item_name:title,item_category:pathname.startsWith("/outdoor-drinkware/")?"Outdoor Drinkware":"Coffee Mug"}]});
  }, [pathname, search]);
  return null;
}
