import Link from "next/link";
import { getTerms } from "./catalog";
export default async function Directory({
  kind,
  title,
  q,
}: {
  kind: "tag" | "category";
  title: string;
  q?: string;
}) {
  const terms = await getTerms();
  const prefix = kind === "category" ? "categories" : "tags";
  const entries =
    terms.status === "ok"
      ? terms.data.filter(
          (t) =>
            t.kind === kind &&
            t.name.toLowerCase().includes((q || "").toLowerCase()),
        )
      : [];
  return (
    <main className="mx-auto grid max-w-4xl gap-7 px-6 py-12">
      <Link href="/apps" className="underline">
        All apps
      </Link>
      <h1 className="text-4xl font-semibold">{title}</h1>
      <form className="flex gap-3">
        <input
          name="q"
          defaultValue={q}
          aria-label={"Find " + kind}
          placeholder={"Find a " + kind}
          className="min-w-0 rounded-lg border p-3"
        />
        <button className="rounded-lg bg-slate-900 px-4 text-white">
          Search
        </button>
      </form>
      {terms.status !== "ok" ? (
        <p role="alert">Directory unavailable.</p>
      ) : !entries.length ? (
        <p>No matches.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-3">
          {entries.map((t) => (
            <li key={t.slug}>
              <Link
                className="block rounded-xl border border-slate-300 p-5 font-medium hover:bg-slate-50"
                href={"/" + prefix + "/" + t.slug}
              >
                {t.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
