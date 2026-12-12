import Link from "next/link";
import { readCatalog } from "../apps/catalog";
import type { Collection } from "../_library/library";
import { seo } from "../_server/seo";
export const dynamic = "force-dynamic";
export const metadata = seo(
  "Public collections | Screely",
  "Explore curated and community app collections.",
  "/collections",
);
export default async function Page() {
  const result = await readCatalog(
    "/api/v1/collections",
    (v): v is Collection[] => Array.isArray(v),
  );
  return (
    <main className="mx-auto grid max-w-4xl gap-6 px-6 py-12">
      <nav className="flex gap-5 underline">
        <Link href="/apps">All apps</Link>
        <Link href="/dashboard/collections">My collections</Link>
      </nav>
      <h1 className="text-4xl font-semibold">Public collections</h1>
      {result.status !== "ok" ? (
        <p role="alert">Collections unavailable.</p>
      ) : result.data.length ? (
        result.data.map((c) => (
          <Link
            className="grid gap-2 rounded-xl border p-5"
            key={c.id}
            href={"/collections/" + c.id}
          >
            {c.curated && (
              <span className="text-sm font-semibold text-teal-800">
                Curated
              </span>
            )}
            <h2 className="text-xl font-medium">{c.name}</h2>
            <p>{c.description}</p>
          </Link>
        ))
      ) : (
        <p>No collections have been shared yet.</p>
      )}
    </main>
  );
}
