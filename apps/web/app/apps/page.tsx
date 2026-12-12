import type { Metadata } from "next";
import Link from "next/link";
import { getCatalogPage } from "./catalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Application catalog | Screely",
  description: "Browse the published apps in the Screely catalog.",
};

function pageHref(page: number) {
  return page === 1 ? "/apps" : "/apps?page=" + page;
}

export default async function AppsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { page: rawPage } = await searchParams;
  const parsedPage =
    typeof rawPage === "string" && /^\d{1,6}$/.test(rawPage)
      ? Number(rawPage)
      : 1;
  const page = parsedPage >= 1 && parsedPage <= 100000 ? parsedPage : 1;
  const result = await getCatalogPage(page);

  return (
    <main className="mx-auto min-h-dvh max-w-6xl px-6 py-12 sm:px-10 sm:py-16">
      <Link
        href="/"
        className="font-medium text-slate-700 underline underline-offset-4"
      >
        Screely
      </Link>
      <header className="mt-10 border-b border-slate-200 pb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
          Application catalog
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Browse published apps and see what each one does.
        </p>
      </header>
      {result.status === "ok" ? (
        <>
          {result.data.items.length > 0 ? (
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {result.data.items.map((app) => (
                <li key={app.slug}>
                  <Link
                    href={`/apps/${app.slug}`}
                    prefetch={false}
                    className="block h-full rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-500 hover:bg-slate-50"
                  >
                    <h2 className="text-lg font-semibold text-slate-950">
                      {app.name}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {app.summary}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-10 text-slate-600">
              {page === 1
                ? "No apps have been published yet."
                : "No apps on this page."}
            </p>
          )}
          {(page > 1 || result.data.has_more) && (
            <nav
              aria-label="Catalog pagination"
              className="mt-8 flex flex-wrap gap-5 border-t border-slate-200 pt-6 text-sm font-medium"
            >
              {page > 1 && (
                <Link
                  href={pageHref(page - 1)}
                  prefetch={false}
                  className="underline underline-offset-4"
                >
                  Previous page
                </Link>
              )}
              <span aria-current="page" className="text-slate-600">
                Page {page}
              </span>
              {result.data.has_more && page < 100000 && (
                <Link
                  href={pageHref(page + 1)}
                  prefetch={false}
                  className="underline underline-offset-4"
                >
                  Next page
                </Link>
              )}
            </nav>
          )}
        </>
      ) : (
        <p role="alert" className="py-10 text-slate-700">
          The catalog is temporarily unavailable. Refresh the page to try again.
        </p>
      )}
    </main>
  );
}
