import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/dashboard/", "/admin/", "/(auth)/", "/login"],
      },
    ],
    sitemap: "https://www.helpdeskxpert.com/sitemap.xml",
  };
}
