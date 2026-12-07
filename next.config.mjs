import { permanentRedirects } from "./lib/site-url.mjs";

const nextConfig = {
  // Isolate local production checks from a running preview. Vercel ignores it.
  distDir: !process.env.VERCEL && process.env.FLASK_LOCAL_BUILD_DIR || ".next",
  agentRules: false,
  allowedDevOrigins: ["127.0.0.1"],
  images: { unoptimized: true },
  async redirects() {
    return permanentRedirects;
  },
};

export default nextConfig;
