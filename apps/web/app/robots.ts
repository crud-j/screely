import type { MetadataRoute } from "next";
import { origin, indexable } from "./_server/seo";
export default function robots(): MetadataRoute.Robots {
  return indexable
    ? {
        rules: {
          userAgent: "*",
          allow: "/",
          disallow: [
            "/admin/",
            "/dashboard/",
            "/profile",
            "/sign-in",
            "/submit",
            "/search",
          ],
        },
        sitemap: origin + "/sitemap.xml",
      }
    : { rules: { userAgent: "*", disallow: "/" } };
}
