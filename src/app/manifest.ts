import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "Ledger · Your everyday money", short_name: "Ledger",
    description: "Income, expenses, budgets, and savings. A little clarity, every day.",
    start_url: "/", scope: "/", display: "standalone", background_color: "#f7f8f5", theme_color: "#265b45",
    orientation: "any", categories: ["finance", "productivity"], lang: "en",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
    ]
  };
}
