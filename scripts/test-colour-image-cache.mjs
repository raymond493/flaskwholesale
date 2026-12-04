import assert from "node:assert/strict";
import { createColourImageCache, createLatestColourRequest } from "../coffee/lib/colour-image-cache.js";

const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
function fakeBrowser() {
    const images = [];
    const cache = createColourImageCache(() => {
        const image = {
            complete: false, naturalWidth: 0, src: "", fetchPriority: "auto",
            decode() { return Promise.resolve(); },
            finish() { this.complete = true; this.naturalWidth = 720; this.onload?.(); },
            fail() { this.complete = true; this.onerror?.(); }
        };
        images.push(image);
        return image;
    });
    return { cache, images, image: url => images.find(i => i.src === url) };
}

// Reuse the in-flight request, promote a clicked image, and wait for decode.
{
    const { cache, images } = fakeBrowser();
    let decoded;
    const a = cache.load("navy", "low");
    images[0].decode = () => new Promise(resolve => { decoded = resolve; });
    assert.equal(cache.load("navy", "high"), a);
    assert.equal(images.length, 1);
    assert.equal(images[0].fetchPriority, "high");
    images[0].finish();
    assert.equal(cache.isReady("navy"), false);
    decoded(); await a;
    assert.equal(cache.isReady("navy"), true);
    await cache.load("navy");
    assert.equal(images.length, 1);
}

// A fast A→B→C selection must never commit late A/B results or update after unmount.
{
    const { cache, image } = fakeBrowser();
    const latest = createLatestColourRequest(cache);
    const visible = [];
    const a = latest.select("a").then(result => { if (result.current) visible.push("a"); });
    const b = latest.select("b").then(result => { if (result.current) visible.push("b"); });
    const c = latest.select("c");
    image("c").finish();
    const selected = await c;
    assert.equal(selected.current, true);
    image("b").finish(); image("a").finish();
    await Promise.all([a, b]);
    assert.deepEqual(visible, []);
    latest.cancel();
    assert.equal(selected.current, false, "Commit checks must remain current even after the promise settled");
    const unmounted = latest.select("d"); latest.cancel(); image("d").finish();
    assert.equal((await unmounted).current, false);
}

// Background work is limited to two requests; a click can bypass its queue.
{
    const { cache, images, image } = fakeBrowser();
    const batch = cache.warm(["a", "b", "c", "d", "e"], 2);
    assert.deepEqual(images.map(i => i.src), ["a", "b"]);
    const clicked = cache.load("e", "high");
    assert.equal(image("e").fetchPriority, "high");
    image("e").finish(); await clicked;
    image("a").finish(); image("b").finish(); await flush();
    assert.deepEqual(images.map(i => i.src), ["a", "b", "e", "c", "d"]);
    image("c").finish(); image("d").finish(); await batch.done;
    assert.equal(images.filter(i => i.src === "e").length, 1);
}

// Failure permits a real retry and must not stop subsequent background colours.
{
    const { cache, images } = fakeBrowser();
    const failure = assert.rejects(cache.load("failed")); images[0].fail(); await failure;
    assert.equal(cache.isReady("failed"), false);
    const retry = cache.load("failed", "high");
    assert.equal(images.length, 2); images[1].finish(); await retry;
    const batch = cache.warm(["bad", "good"], 1);
    images[2].fail(); await flush();
    assert.equal(images[3].src, "good"); images[3].finish(); await batch.done;
}

// Leaving the gallery cancels queued background requests, without corrupting cache.
{
    const { cache, images } = fakeBrowser();
    const batch = cache.warm(["a", "b", "never-started"], 2);
    batch.cancel(); images[0].finish(); images[1].finish(); await batch.done;
    assert.equal(images.length, 2);
    assert.equal(cache.isReady("a"), true);
}
console.log("PASS colour loading: decoded cache, priority promotion, deduplication, rapid selections, cancellation, failure/retry and two-request background queue.");
