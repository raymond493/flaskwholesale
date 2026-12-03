"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { captureCurrentTumblerAttribution } from "@/coffee/lib/inquiry-attribution";

export function TumblerAttributionCapture() {
  return <Suspense fallback={null}><CaptureCurrentTouch /></Suspense>;
}

function CaptureCurrentTouch() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(() => {
    captureCurrentTumblerAttribution();
  }, [pathname, search]);
  return null;
}
