const siteHosts = new Set(["flaskwholesale.com", "www.flaskwholesale.com"]);
const oldMoldPath = "/stainless-steel-drinkware-custom-solutions/custom-mold-service";
const moldPath = "/stainless-steel-drinkware-custom-solutions/custom-drinkware-mold";

// Repair only verified migrated links, without changing the source CMS content.
export function repairContentLinks(html = "") {
  return html.replace(
    /<a\b([^>]*?)\shref\s*=\s*(["'])(.*?)\2([^>]*)>([\s\S]*?)<\/a\s*>/gi,
    (anchor, before, quote, href, after, content) => {
      let url;
      try {
        url = new URL(href, "https://www.flaskwholesale.com");
      } catch {
        return anchor;
      }
      if (!["http:", "https:"].includes(url.protocol) || !siteHosts.has(url.hostname)) return anchor;

      const path = url.pathname.replace(/\/+$/, "");
      // There is no published article behind this imported placeholder.
      if (path === "/YOUR-ARTICLE-URL") return content;
      if (path !== oldMoldPath) return anchor;

      const destination = `${moldPath}${url.search}${url.hash}`;
      return `<a${before} href=${quote}${destination}${quote}${after}>${content}</a>`;
    },
  );
}
