import "server-only";

import { cache } from "react";
import { fetchApi } from "../_server/api";

export type Term = {
  kind: "category" | "tag" | "platform";
  slug: string;
  name: string;
};
export type Shot = {
  id: string;
  alt: string;
  description: string;
  source: string;
  platform: string;
  device: string;
  width: number;
  height: number;
  is_primary: boolean;
  position: number;
};
export type AppSummary = {
  slug: string;
  name: string;
  summary: string;
  cover?: string | null;
  categories: string[];
  tags: string[];
  platforms: string[];
};
type AppDetail = AppSummary & {
  description: string;
  screenshots: Shot[];
  related: AppSummary[];
  developer_slug?: string | null;
};
type CatalogPage = { items: AppSummary[]; page: number; has_more: boolean };
type CatalogResult<T> =
  { status: "ok"; data: T } | { status: "missing" } | { status: "unavailable" };

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isAppSummary(value: unknown): value is AppSummary {
  if (!value || typeof value !== "object") return false;
  const app = value as Partial<AppSummary>;
  return (
    typeof app.slug === "string" &&
    app.slug.length <= 80 &&
    slugPattern.test(app.slug) &&
    typeof app.name === "string" &&
    typeof app.summary === "string" &&
    [app.categories, app.tags, app.platforms].every(
      (a) =>
        Array.isArray(a) &&
        a.every((s) => typeof s === "string" && slugPattern.test(s)),
    )
  );
}

function isCatalogPage(value: unknown): value is CatalogPage {
  if (!value || typeof value !== "object") return false;
  const page = value as Partial<CatalogPage>;
  return (
    Array.isArray(page.items) &&
    page.items.every(isAppSummary) &&
    Number.isSafeInteger(page.page) &&
    typeof page.has_more === "boolean"
  );
}

function isAppDetail(value: unknown): value is AppDetail {
  return (
    isAppSummary(value) &&
    "screenshots" in value &&
    Array.isArray(value.screenshots) &&
    "related" in value &&
    Array.isArray(value.related) &&
    value.related.every(isAppSummary) &&
    "description" in value &&
    typeof value.description === "string" &&
    (!("developer_slug" in value) ||
      value.developer_slug === null ||
      (typeof value.developer_slug === "string" &&
        slugPattern.test(value.developer_slug)))
  );
}

export async function readCatalog<T>(
  path: string,
  validate: (value: unknown) => value is T,
): Promise<CatalogResult<T>> {
  try {
    const response = await fetchApi(path);
    if (response.status === 404) return { status: "missing" };
    if (!response.ok) return { status: "unavailable" };
    const data: unknown = await response.json();
    return validate(data) ? { status: "ok", data } : { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}

export const getTerms = cache(() =>
  readCatalog(
    "/api/v1/terms",
    (v): v is Term[] =>
      Array.isArray(v) &&
      v.every((t) => typeof t?.name === "string" && slugPattern.test(t.slug)),
  ),
);
export function getCatalogPage(
  page: number,
  filters: Record<string, string> = {},
) {
  return readCatalog(
    "/api/v1/apps?" + new URLSearchParams({ ...filters, page: String(page) }),
    isCatalogPage,
  );
}

export const getCatalogApp = cache(
  async (slug: string): Promise<CatalogResult<AppDetail>> => {
    if (slug.length > 80 || !slugPattern.test(slug))
      return { status: "missing" };
    return readCatalog("/api/v1/apps/" + encodeURIComponent(slug), isAppDetail);
  },
);
