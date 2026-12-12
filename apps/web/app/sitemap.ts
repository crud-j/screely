import type { MetadataRoute } from "next";
import { origin, indexable } from "./_server/seo";
import { fetchApi } from "./_server/api";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexable) return [];
  const response = await fetchApi("/api/v1/sitemap");
  if (!response.ok) throw new Error("Sitemap unavailable");
  const paths: string[] = await response.json();
  return ["/", "/apps", "/categories", "/tags", "/collections", ...paths].map(
    (path) => ({ url: origin + path }),
  );
}
