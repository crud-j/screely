import "server-only";

import { cache } from "react";
import { fetchApi } from "../_server/api";

type AppSummary = { slug: string; name: string; summary: string };
type AppDetail = AppSummary & {
  description: string;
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
    typeof app.summary === "string"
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

export function getCatalogPage(page: number) {
  return readCatalog("/api/v1/apps?page=" + page, isCatalogPage);
}

export const getCatalogApp = cache(
  async (slug: string): Promise<CatalogResult<AppDetail>> => {
    if (slug.length > 80 || !slugPattern.test(slug))
      return { status: "missing" };
    return readCatalog("/api/v1/apps/" + encodeURIComponent(slug), isAppDetail);
  },
);
