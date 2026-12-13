import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getCatalogPage, getTerms, type Term } from "./catalog";
import { seo } from "../_server/seo";
import { Sponsored } from "./sponsored";

export const dynamic = "force-dynamic";
export type Search = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export async function generateMetadata({ searchParams }: Search) {
  const params = await searchParams;
  return Object.keys(params).length
    ? { title: "Search apps | Screely", robots: { index: false } }
    : seo(
        "Application catalog | Screely",
        "Browse published apps by category, tag and platform.",
        "/apps",
      );
}
export default async function AppsPage(props: Search) {
  return Browse(props);
}

export async function Browse({
  searchParams,
  kind,
  slug,
}: Search & { kind?: Term["kind"]; slug?: string }) {
  const params = await searchParams;
  const terms = await getTerms();
  const term =
    terms.status === "ok"
      ? terms.data.find((t) => t.kind === kind && t.slug === slug)
      : undefined;
  if (kind && terms.status === "ok" && !term) notFound();
  const page = Math.min(
    100000,
    Math.max(1, Number.parseInt(String(params.page), 10) || 1),
  );
  const filters: Record<string, string> = {};
  for (const k of ["q", "category", "tag", "platform", "sort"]) {
    const v = params[k];
    if (typeof v === "string" && v && v.length <= (k === "q" ? 120 : 80))
      filters[k] = v;
  }
  if (kind && slug) filters[kind] = slug;
  if (!["name", "popular", "recent"].includes(filters.sort))
    delete filters.sort;
  const result = await getCatalogPage(page, filters);
  const pageHref = (n: number) =>
    "/apps?" + new URLSearchParams({ ...filters, page: String(n) });
  const options = terms.status === "ok" ? terms.data : [];
  const form =
    "min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm";
  return (
    <main className="mx-auto max-w-6xl px-6 py-10 sm:px-10">
      <nav className="flex flex-wrap gap-5 text-sm font-medium">
        <Link href="/" className="mr-auto text-xl font-bold tracking-tight">
          Screely
        </Link>
        <Link href="/categories">Categories</Link>
        <Link href="/tags">Tags</Link>
        <Link href="/collections">Collections</Link>
        <Link prefetch={false} href="/dashboard/favorites">
          Favorites
        </Link>
      </nav>
      <header className="mt-12">
        <h1 className="text-4xl font-semibold tracking-tight">
          {term?.name ?? "Application catalog"}
        </h1>
        <p className="mt-3 text-slate-600">
          Find apps by what they do and where they run.
        </p>
      </header>
      <form
        action="/apps"
        className="mt-7 grid gap-3 rounded-2xl bg-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-6"
      >
        <input
          className={form + " lg:col-span-4"}
          type="search"
          aria-label="Search apps"
          name="q"
          maxLength={120}
          defaultValue={filters.q}
          placeholder="Search by app, developer or keyword"
        />
        <button className="rounded-lg bg-slate-950 px-4 py-2 font-medium text-white">
          Search
        </button>
        <Link
          className="self-center text-center text-sm underline"
          href="/apps"
        >
          Clear filters
        </Link>
        {(["category", "tag", "platform"] as const).map((key) => (
          <select
            className={form}
            key={key}
            aria-label={key}
            name={key}
            defaultValue={filters[key] ?? ""}
          >
            <option value="">Any {key}</option>
            {options
              .filter((t) => t.kind === key)
              .map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name}
                </option>
              ))}
          </select>
        ))}
        <select
          aria-label="Sort"
          className={form}
          name="sort"
          defaultValue={filters.sort}
        >
          <option value="name">Name A–Z</option>
          <option value="recent">Recently published</option>
          <option value="popular">Most saved</option>
        </select>
      </form>
      {terms.status !== "ok" && (
        <p role="alert">Filter options are unavailable.</p>
      )}
      {result.status !== "ok" ? (
        <p role="alert">
          The catalog is temporarily unavailable. Refresh the page to try again.
        </p>
      ) : (
        <>
          {!kind &&
            page === 1 &&
            Object.keys(params).every((k) => k === "page") && <Sponsored />}
          {result.data.items.length ? (
            <ul
              aria-label="Catalog results"
              className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {result.data.items.map((app) => (
                <li key={app.slug}>
                  <Link
                    prefetch={false}
                    href={"/apps/" + app.slug}
                    className="block h-full overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-slate-500 hover:shadow-md"
                  >
                    {app.cover && (
                      <Image
                        unoptimized
                        width={320}
                        height={180}
                        src={"/media/" + app.cover + "?thumb=1"}
                        alt=""
                        className="aspect-video w-full bg-slate-100 object-contain"
                      />
                    )}
                    <div className="p-5">
                      <h2 className="text-xl font-semibold">{app.name}</h2>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {app.summary}
                      </p>
                      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-teal-800">
                        {app.platforms.join(" · ")}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-10">
              {page > 1
                ? "No apps on this page."
                : Object.keys(filters).length
                  ? "No apps match these filters."
                  : "No apps have been published yet."}
            </p>
          )}
          {(page > 1 || result.data.has_more) && (
            <nav className="mt-8 flex gap-5 border-t pt-6 text-sm">
              {page > 1 && <Link href={pageHref(page - 1)}>Previous page</Link>}
              <span>Page {page}</span>
              {result.data.has_more && page < 100000 && (
                <Link href={pageHref(page + 1)}>Next page</Link>
              )}
            </nav>
          )}
        </>
      )}
    </main>
  );
}
