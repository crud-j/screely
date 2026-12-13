import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getCatalogApp, getTerms } from "../catalog";
import { SaveApp } from "../../_library/library";
import { origin, seo } from "../../_server/seo";

export const dynamic = "force-dynamic";
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
};
export async function generateMetadata({ params }: Props) {
  const result = await getCatalogApp((await params).slug);
  return result.status === "ok"
    ? seo(
        result.data.name + " | Screely",
        result.data.summary,
        "/apps/" + result.data.slug,
        result.data.cover,
      )
    : { robots: { index: false } };
}
export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const result = await getCatalogApp(slug);
  if (result.status === "missing") notFound();
  if (result.status !== "ok")
    return (
      <main className="mx-auto max-w-3xl p-10">
        <h1>App details unavailable</h1>
        <p role="alert">Refresh the page to try again.</p>
      </main>
    );
  const app = result.data;
  const terms = await getTerms();
  const { error, saved } = await searchParams;
  const schema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: app.name,
    description: app.summary,
    url: origin + "/apps/" + app.slug,
    operatingSystem: app.platforms,
    applicationCategory: app.categories,
    screenshot: app.screenshots.map((s) => origin + "/media/" + s.id),
  };
  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-6 py-12 sm:px-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <Link
        prefetch={false}
        href="/apps"
        className="underline underline-offset-4"
      >
        All apps
      </Link>
      <header className="grid gap-4">
        <h1 className="text-5xl font-semibold tracking-tight">{app.name}</h1>
        {app.developer_slug && (
          <Link
            className="underline"
            prefetch={false}
            href={"/developers/" + app.developer_slug}
          >
            By {app.developer_slug}
          </Link>
        )}
        <p className="text-lg text-slate-600">{app.summary}</p>
        <div className="flex flex-wrap gap-2">
          {(["category", "tag", "platform"] as const).flatMap((k) =>
            (k === "category"
              ? app.categories
              : k === "tag"
                ? app.tags
                : app.platforms
            ).map((s) => (
              <Link
                className="rounded-full bg-teal-50 px-3 py-1 text-sm font-medium text-teal-900"
                key={k + s}
                href={
                  (k === "category"
                    ? "/categories/"
                    : k === "tag"
                      ? "/tags/"
                      : "/apps?platform=") + s
                }
              >
                {terms.status === "ok"
                  ? (terms.data.find((t) => t.kind === k && t.slug === s)
                      ?.name ?? s)
                  : s}
              </Link>
            )),
          )}
        </div>
        <SaveApp slug={app.slug} />
        {!app.developer_slug && (
          <Link
            className="w-fit text-sm font-semibold underline"
            prefetch={false}
            href={"/dashboard/developer/claims?app=" + app.slug}
          >
            Claim this app
          </Link>
        )}
        {error ? (
          <p role="alert">Couldn’t save this app. Try again.</p>
        ) : saved ? (
          <p role="status">Library updated.</p>
        ) : null}
      </header>
      {app.screenshots.length > 0 && (
        <section>
          <h2 className="mb-5 text-2xl font-semibold">Screenshots</h2>
          <div className="flex snap-x gap-5 overflow-x-auto pb-5">
            {app.screenshots.map((s) => (
              <figure
                key={s.id}
                className="w-fit max-w-full shrink-0 snap-start"
              >
                <a href={"/media/" + s.id}>
                  <Image
                    unoptimized
                    src={"/media/" + s.id}
                    width={s.width}
                    height={s.height}
                    alt={s.alt}
                    className="max-h-[65vh] w-auto max-w-full rounded-xl border border-slate-200 object-contain"
                  />
                </a>
                <figcaption className="mt-3 text-sm text-slate-600">
                  {s.description} · {s.device} · {s.platform} · Source:{" "}
                  {s.source}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
      <section className="border-t border-slate-200 pt-7">
        <h2 className="text-xl font-semibold">About this app</h2>
        <p className="mt-3 whitespace-pre-line leading-7">{app.description}</p>
      </section>
      {!!app.related.length && (
        <section>
          <h2 className="text-xl font-semibold">Related apps</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {app.related.map((a) => (
              <Link
                key={a.slug}
                className="rounded-xl border p-5"
                href={"/apps/" + a.slug}
              >
                <strong>{a.name}</strong>
                <p>{a.summary}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
