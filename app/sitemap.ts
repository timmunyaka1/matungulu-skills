import type { MetadataRoute } from "next";
import { searchBoda, searchProducts, searchProviders } from "@/lib/data";
import { site } from "@/lib/site";

// Rebuilt at most once an hour, so new listings reach search engines quickly
// without hitting the database on every crawl.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: `${site.url}${path}`,
    changeFrequency: "daily",
    priority,
  });

  // If the database is unreachable, still serve the main pages.
  const [fundis, riders, items] = await Promise.all([
    searchProviders({}, 1000).catch(() => []),
    searchBoda({}, 1000).catch(() => []),
    searchProducts({}, 1000).catch(() => []),
  ]);

  return [
    page("/", 1),
    page("/search", 0.9),
    page("/boda", 0.8),
    page("/shop", 0.8),
    page("/list", 0.6),
    page("/boda/join", 0.5),
    page("/shop/sell", 0.5),
    { url: `${site.url}/about`, changeFrequency: "monthly", priority: 0.3 },
    ...fundis.map((f) => page(`/fundi/${f.id}`, 0.7)),
    ...riders.map((r) => page(`/boda/${r.id}`, 0.6)),
    ...items.filter((x) => x.status === "active").map((x) => page(`/shop/${x.id}`, 0.5)),
  ];
}
