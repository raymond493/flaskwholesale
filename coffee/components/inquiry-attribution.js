"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { captureTumblerAttribution } from "@/coffee/lib/inquiry-attribution";

export function TumblerAttributionCapture() {
  const pathname = usePathname();
  useEffect(() => {
    try { captureTumblerAttribution(window.localStorage, window.location.href, document.referrer); } catch {}
  }, [pathname]);
  return null;
}
