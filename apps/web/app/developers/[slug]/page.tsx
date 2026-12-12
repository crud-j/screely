import { cache } from "react";
import { seo } from "../../_server/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readCatalog } from "../../apps/catalog";
import type { Developer } from "../../_workflow/service";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
const get = cache(async (slug: string) => {
  if (slug.length > 80 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound();
  return readCatalog(
    "/api/v1/developers/" + slug,
    (v): v is Developer =>
      !!v &&
      typeof v === "object" &&
      "slug" in v &&
      v.slug === slug &&
      "name" in v &&
      typeof v.name === "string" &&
      "bio" in v &&
      typeof v.bio === "string",
  );
});
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const result = await get(slug);
  return result.status === "ok"
    ? seo(
        result.data.name + " | Screely",
        result.data.bio,
        "/developers/" + slug,
      )
    : { robots: { index: false } };
}
export default async function DeveloperPage({ params }: Props) {
  const result = await get((await params).slug);
  if (result.status === "missing") notFound();
  return (
    <main className="mx-auto grid max-w-2xl gap-6 px-6 py-12 break-words">
      <Link href="/apps" className="underline">
        All apps
      </Link>
      {result.status === "ok" ? (
        <>
          <h1 className="text-4xl font-semibold">{result.data.name}</h1>
          <p className="whitespace-pre-line">{result.data.bio}</p>
        </>
      ) : (
        <p role="alert">Developer profile unavailable.</p>
      )}
    </main>
  );
}
