import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // The manage page only works with a seller's private link.
    rules: { userAgent: "*", allow: "/", disallow: "/shop/manage" },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
