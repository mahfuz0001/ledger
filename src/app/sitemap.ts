import type { MetadataRoute } from "next";
import { publicSiteUrl } from "@/lib/site";
export default function sitemap(): MetadataRoute.Sitemap {
  const site = publicSiteUrl();
  // Only public marketing content. Never enumerate users or financial records.
  return site ? [{ url: site.href, changeFrequency: "monthly", priority: 1 }] : [];
}
