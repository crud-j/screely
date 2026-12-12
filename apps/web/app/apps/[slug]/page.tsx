import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCatalogApp } from "../catalog";

export const dynamic = "force-dynamic";

type AppPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({
  params,
}: AppPageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getCatalogApp(slug);
  if (result.status !== "ok") {
    return { title: "Application | Screely", robots: { index: false } };
  }
  return {
    title: `${result.data.name} | Screely`,
    description: result.data.summary,
  };
}

export default async function AppPage({ params }: AppPageProps) {
  const { slug } = await params;
  const result = await getCatalogApp(slug);
  if (result.status === "missing") notFound();

  return (
    <main className="mx-auto min-h-dvh max-w-4xl px-6 py-12 sm:px-10 sm:py-16">
      <Link
        href="/apps"
        prefetch={false}
        className="font-medium text-slate-700 underline underline-offset-4"
      >
        All apps
      </Link>
      {result.status === "ok" ? (
        <article className="mt-10">
          <header className="border-b border-slate-200 pb-8">
            <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
              {result.data.name}
            </h1>
            <p className="mt-3 text-lg leading-7 text-slate-600">
              {result.data.summary}
            </p>
            {result.data.developer_slug && (
              <Link
                className="mt-4 inline-block underline"
                prefetch={false}
                href={"/developers/" + result.data.developer_slug}
              >
                By {result.data.developer_slug}
              </Link>
            )}
          </header>
          <section aria-labelledby="about-app" className="mt-8">
            <h2 id="about-app" className="text-xl font-semibold text-slate-950">
              About this app
            </h2>
            <p className="mt-3 leading-7 whitespace-pre-line text-slate-700">
              {result.data.description}
            </p>
          </section>
        </article>
      ) : (
        <>
          <h1 className="mt-10 text-3xl font-semibold text-slate-950">
            App details unavailable
          </h1>
          <p role="alert" className="mt-3 text-slate-700">
            Refresh the page to try again.
          </p>
        </>
      )}
    </main>
  );
}
