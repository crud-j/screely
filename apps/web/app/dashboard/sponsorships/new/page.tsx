import Link from "next/link";
import { Shell } from "../../../_workflow/shell";
import { loadWorkflow } from "../../../_workflow/service";
import { Editor } from "../../../_sponsor/cards";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ app?: string; page?: string }>;
}) {
  const { app, page } = await searchParams;
  const n = Number(page) || 1;
  const list = await loadWorkflow<
    { name: string; slug: string; verified: boolean }[]
  >("developers/me/apps?page=" + n);
  const current =
    list.ok && list.data.find((a) => a.verified && a.slug === app);
  return (
    <Shell title="New sponsorship">
      {!list.ok ? (
        <p role="alert">{list.error}</p>
      ) : current ? (
        <>
          <h2 className="text-xl font-semibold">{current.name}</h2>
          <Editor slug={current.slug} />
        </>
      ) : (
        <>
          <p>Choose one verified app to promote.</p>
          {list.data
            .filter((a) => a.verified)
            .map((a) => (
              <Link
                key={a.slug}
                className="rounded-xl border p-4"
                href={"?page=" + n + "&app=" + a.slug}
              >
                {a.name}
              </Link>
            ))}
          {list.data.length === 20 && (
            <Link href={"?page=" + (n + 1)}>Next apps</Link>
          )}
          <Link href="/dashboard/developer/apps" className="underline">
            Check app ownership
          </Link>
        </>
      )}
    </Shell>
  );
}
