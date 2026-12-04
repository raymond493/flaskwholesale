"use client";
import { useEffect, useRef, useState } from "react";
import { colourImageCache, createLatestColourRequest } from "@/coffee/lib/colour-image-cache";

export function ColourProductImage({ image, previews = [], productName, fallbackImage, zoom = false }) {
    const src = image.previewImageUrl;
    const [displayed, setDisplayed] = useState(fallbackImage || image);
    const [failed, setFailed] = useState("");
    const [attempt, setAttempt] = useState(0);
    const latest = useRef(null);
    const initialSrc = useRef(src);
    if (!latest.current) latest.current = createLatestColourRequest(colourImageCache);
    const previewKey = previews.map(preview => preview.previewImageUrl).filter(Boolean).join("\n");

    useEffect(() => {
        const request = latest.current;
        request.select(src).then(result => {
            if (!result.current) return;
            if (result.ok) { setDisplayed(image); setFailed(""); }
            else setFailed(src);
        });
        return () => request.cancel();
    }, [image, src, attempt]);

    useEffect(() => {
        if (!fallbackImage?.previewImageUrl || colourImageCache.isReady(fallbackImage.previewImageUrl)) return;
        let current = true;
        colourImageCache.load(fallbackImage.previewImageUrl, "high").then(() => {
            if (current) setDisplayed(fallbackImage);
        }).catch(() => {});
        return () => { current = false; };
    }, [fallbackImage]);

    useEffect(() => {
        let stopped = false, batch, idle, timer;
        // Do not compete with the first product image. Data-saving connections
        // still load the chosen colour immediately, but skip background work.
        colourImageCache.load(initialSrc.current, "high").catch(() => {}).then(() => {
            if (stopped || navigator.connection?.saveData || !previewKey) return;
            const start = () => {
                if (!stopped) batch = colourImageCache.warm(previewKey.split("\n").filter(url => url && url !== initialSrc.current), 2);
            };
            if (window.requestIdleCallback) idle = window.requestIdleCallback(start, { timeout: 1000 });
            else timer = setTimeout(start, 0);
        });
        return () => { stopped = true; batch?.cancel(); if (idle !== undefined) window.cancelIdleCallback(idle); if (timer !== undefined) clearTimeout(timer); };
    }, [previewKey]);

    const ready = colourImageCache.isReady(src);
    const visible = ready ? image : fallbackImage && colourImageCache.isReady(fallbackImage.previewImageUrl) ? fallbackImage : displayed;
    const pending = visible.previewImageUrl !== src && failed !== src;
    const label = image.alt?.split(" CM-04")[0] || "selected colour";
    return <>
        <img key={`${visible.previewImageUrl}:${attempt}`} src={visible.previewImageUrl} alt={visible.alt || productName}
            width={zoom ? undefined : 720} height={zoom ? undefined : 720} loading="eager" fetchPriority="high" decoding="async"
            data-colour-preview={zoom ? undefined : "720"} data-colour-zoom={zoom ? "original" : undefined} aria-busy={pending}
            className="absolute inset-0 h-full w-full object-contain" />
        {pending ? <span role="status" className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full bg-white/95 px-3 py-1 text-xs text-slate-700 shadow-sm">{zoom ? "Loading full-size image…" : `Loading ${label}…`}</span> : null}
        {failed === src ? <button type="button" onClick={() => { setFailed(""); setAttempt(value => value + 1); }} className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full bg-white px-3 py-2 text-xs text-slate-700 shadow-sm">Couldn’t load {zoom ? "full-size image" : label}. Retry</button> : null}
    </>;
}
