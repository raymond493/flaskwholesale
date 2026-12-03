import { permanentRedirects } from "./lib/site-url.mjs";

const nextConfig = {
  agentRules: false,
  allowedDevOrigins: ["127.0.0.1"],
  images: { unoptimized: true },
  async redirects() {
    return permanentRedirects;
  },
};

export default nextConfig;
