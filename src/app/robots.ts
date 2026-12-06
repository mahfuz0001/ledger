import type { MetadataRoute } from "next";
import { publicSiteUrl } from "@/lib/site";
export default function robots(): MetadataRoute.Robots {
  const site = publicSiteUrl();
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/offline.html"] }, ...(site && { sitemap: new URL("/sitemap.xml", site).href }) };
}
