import { getTerms } from "../apps/catalog";
import Link from "next/link";
import { WorkflowForm } from "./form";
import { Shell } from "./shell";
import { OwnedApps } from "../_ownership/claims";
import { loadWorkflow, type Attempt } from "./service";

export type ListProps = { searchParams: Promise<{ page?: string }> };
export async function Submissions({
  review,
  searchParams,
}: ListProps & { review: boolean }) {
  const n = Number((await searchParams).page);
  const page = Number.isInteger(n) && n > 0 && n <= 100000 ? n : 1;
  const result = await loadWorkflow<Attempt[]>(
    "submissions?review=" + review + "&page=" + page,
  );
  const terms = await getTerms();
  return (
    <Shell title={review ? "Submission review" : "Your submissions"}>
      {!result.ok ? (
        <p role="alert">{result.error}</p>
      ) : (
        <>
          {review ? (
            <p>Approval keeps the app private until publication.</p>
          ) : (
            <Link
              href="/submit"
              className="w-fit rounded-md bg-slate-900 px-4 py-2 text-white"
            >
              Submit an app
            </Link>
          )}
          {review ? (
            <Link href="/admin/claims" className="underline">
              Review app ownership
            </Link>
          ) : (
            <OwnedApps page={page} />
          )}
          {review && (
            <Link href="/admin/sponsorships" className="underline">
              Review sponsored cards
            </Link>
          )}
          {review && (
            <Link href="/admin/publication" className="underline">
              Publish apps, review images and manage taxonomy
            </Link>
          )}
          {!result.data.length && (
            <p>
              {review
                ? "No submissions awaiting review."
                : "No submissions on this page."}
            </p>
          )}
          {result.data.map((item) => (
            <article
              key={item.id}
              className="grid gap-4 rounded-xl border border-slate-300 p-5"
            >
              <header>
                <p className="text-sm font-medium text-slate-600">
                  {item.developer} · /apps/{item.slug}
                </p>
                <h2 className="mt-2 text-xl font-semibold">{item.name}</h2>
              </header>
              <p>{item.summary}</p>
              <p className="text-sm text-slate-600">
                {[...item.category, ...item.tag, ...item.platform].join(" · ")}
              </p>
              {!review && item.latest && (
                <Link
                  href={"/dashboard/developer/screenshots?app=" + item.slug}
                  className="underline"
                >
                  Manage screenshots
                </Link>
              )}
              <p className="whitespace-pre-line">{item.description}</p>
              {review ? (
                <WorkflowForm kind="review" item={item} />
              ) : (
                <>
                  <p className="font-medium">
                    {item.status === "PENDING_REVIEW"
                      ? "Pending review"
                      : item.status === "APPROVED"
                        ? "Approved"
                        : "Rejected"}
                  </p>
                  {item.reason && <p>Feedback: {item.reason}</p>}
                  {item.status === "REJECTED" && item.latest && (
                    <details>
                      <summary className="mb-4 cursor-pointer font-semibold underline">
                        Revise submission
                      </summary>
                      {terms.status === "ok" ? (
                        <WorkflowForm
                          terms={terms.data}
                          kind="submit"
                          item={item}
                        />
                      ) : (
                        <p>Classification unavailable.</p>
                      )}
                    </details>
                  )}
                </>
              )}
            </article>
          ))}
          <nav className="flex gap-4 underline">
            {page > 1 && (
              <Link href={"?page=" + (page - 1)}>Previous page</Link>
            )}
            {result.data.length === 20 && page < 100000 && (
              <Link href={"?page=" + (page + 1)}>Next page</Link>
            )}
          </nav>
        </>
      )}
    </Shell>
  );
}
