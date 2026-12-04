// Browser-only image work starts from effects, after the visible hero has loaded.
// Keep decoded images alive so a colour click can reuse the exact same URL.
export function createColourImageCache(createImage = () => new window.Image()) {
    const records = new Map();
    function load(url, priority = "low") {
        const existing = records.get(url);
        if (existing) {
            if (priority === "high") existing.image.fetchPriority = "high";
            return existing.promise;
        }
        const image = createImage();
        image.decoding = "async";
        image.fetchPriority = priority;
        const record = { image, ready: false, promise: null };
        let resolve, reject, decoding = false, finished = false;
        record.promise = new Promise((done, fail) => { resolve = done; reject = fail; });
        records.set(url, record);
        function fail() {
            if (finished) return;
            finished = true;
            records.delete(url);
            image.onload = image.onerror = null;
            reject(new Error("Colour image could not be loaded"));
        }
        async function loaded() {
            if (finished || decoding) return;
            decoding = true;
            try {
                if (image.decode) await image.decode();
                if (!image.naturalWidth) throw new Error("Empty colour image");
                finished = true;
                record.ready = true;
                image.onload = image.onerror = null;
                resolve(image);
            } catch { fail(); }
        }
        image.onload = loaded;
        image.onerror = fail;
        image.src = url;
        if (image.complete && image.naturalWidth) void loaded();
        return record.promise;
    }
    function warm(urls, concurrency = 2) {
        const queue = [...new Set(urls)];
        let next = 0, stopped = false;
        async function worker() {
            while (!stopped && next < queue.length) {
                const url = queue[next++];
                try { await load(url, "low"); } catch { /* A failed preview must not stop the other colours. */ }
            }
        }
        return {
            done: Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, worker)),
            cancel() { stopped = true; }
        };
    }
    return { load, warm, isReady: url => Boolean(records.get(url)?.ready) };
}

export function createLatestColourRequest(cache) {
    let generation = 0;
    return {
        async select(url) {
            const request = ++generation;
            try {
                await cache.load(url, "high");
                return { get current() { return request === generation; }, ok: true };
            } catch {
                return { get current() { return request === generation; }, ok: false };
            }
        },
        cancel() { generation++; }
    };
}

export const colourImageCache = createColourImageCache();
