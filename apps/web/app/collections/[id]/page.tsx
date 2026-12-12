import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { readCatalog } from "../../apps/catalog";
import type { Collection } from "../../_library/library";
import { seo } from "../../_server/seo";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };
const get = cache(async (id: string) => {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) notFound();
  const result = await readCatalog(
    "/api/v1/collections/" + id,
    (v): v is Collection =>
      !!v && typeof v === "object" && "apps" in v && Array.isArray(v.apps),
  );
  if (result.status === "missing") notFound();
  return result.status === "ok" ? result.data : null;
});
export async function generateMetadata({ params }: Props) {
  const c = await get((await params).id);
  return c
    ? seo(
        c.name + " | Screely",
        c.description || "A public application collection.",
        "/collections/" + c.id,
      )
    : { robots: { index: false } };
}
export default async function Page({ params }: Props) {
  const c = await get((await params).id);
  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-6 py-12">
      <Link className="underline" href="/collections">
        Public collections
      </Link>
      {c ? (
        <>
          <h1 className="text-4xl font-semibold">{c.name}</h1>
          <p>{c.description}</p>
          {!c.apps.length && <p>No published apps yet.</p>}
          {c.apps.map((a) => (
            <Link
              className="rounded-xl border p-5"
              key={a.slug}
              href={"/apps/" + a.slug}
            >
              <h2 className="text-xl font-semibold">{a.name}</h2>
              <p>{a.summary}</p>
            </Link>
          ))}
        </>
      ) : (
        <p role="alert">Collection unavailable.</p>
      )}
    </main>
  );
}
