import Link from "next/link";
import { loadWorkflow } from "../_workflow/service";
import { Shell } from "../_workflow/shell";
import { OwnershipForm } from "./form";

type Check = {
  id: string;
  slug: string;
  name: string;
  developer: string;
  claimant: string;
  store: string;
  external_id: string;
  publisher: string | null;
  site: string | null;
  matched: boolean;
  method: string | null;
  evidence: string | null;
  status: "OPEN" | "PROVED" | "REVIEW" | "APPROVED" | "REJECTED";
  active: boolean;
  reason: string | null;
  unowned: boolean;
  claim: boolean;
};
type Owned = { slug: string; name: string; verified: boolean };
const field =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-950";
const button =
  "w-fit rounded-lg bg-slate-950 px-4 py-2.5 font-medium text-white hover:bg-teal-800";

export async function OwnedApps({ page }: { page: number }) {
  const result = await loadWorkflow<Owned[]>("developers/me/apps?page=" + page);
  return (
    <section className="grid gap-3 rounded-xl bg-slate-50 p-5">
      <div className="flex flex-wrap justify-between gap-2">
        <h2 className="font-semibold">Published apps</h2>
        <Link href="/dashboard/developer/claims" className="text-sm underline">
          Ownership checks
        </Link>
      </div>
      {!result.ok ? (
        <p role="alert">{result.error}</p>
      ) : (
        <>
          {result.data.length === 0 && (
            <p className="text-sm">Published and claimed apps appear here.</p>
          )}
          {result.data.map((app) => (
            <div
              key={app.slug}
              className="grid gap-2 border-t border-slate-200 pt-3"
            >
              <Link href={"/apps/" + app.slug} className="font-semibold">
                {app.name}
              </Link>
              <div className="flex flex-wrap gap-4 text-sm">
                {app.verified ? (
                  <span className="text-teal-800">Verified owner</span>
                ) : (
                  <Link
                    className="underline"
                    href={"/dashboard/developer/claims?app=" + app.slug}
                  >
                    Verify ownership
                  </Link>
                )}
                <Link
                  className="underline"
                  href={"/dashboard/developer/screenshots?app=" + app.slug}
                >
                  Screenshots
                </Link>
              </div>
            </div>
          ))}
          {result.data.length === 20 && (
            <Link className="underline" href={"?page=" + (page + 1)}>
              More published apps
            </Link>
          )}
        </>
      )}
    </section>
  );
}

const labels = {
  OPEN: "Awaiting evidence",
  PROVED: "Ready to claim",
  REVIEW: "In review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};
function OwnerSteps({ item }: { item: Check }) {
  const { slug, id } = item;
  if (item.status === "PROVED")
    return (
      <OwnershipForm op="claim" slug={slug} id={id}>
        <button className={button}>Submit claim</button>
      </OwnershipForm>
    );
  if (item.status !== "OPEN") return null;
  return (
    <>
      {item.site && item.active && (
        <OwnershipForm op="verify" id={id} slug={slug}>
          <p>
            Publish the one-time file on {item.site}. If you lost your code,
            start a new check.
          </p>
          <button className={button}>Check website</button>
        </OwnershipForm>
      )}
      <OwnershipForm op="evidence" id={id} slug={slug}>
        <label>
          Evidence type
          <select className={field} name="method">
            <option value="publisher">Official publisher confirmation</option>
            <option value="account">Store account ownership</option>
          </select>
        </label>
        <label>
          Evidence reference
          <textarea
            className={field}
            required
            name="reference"
            minLength={10}
            maxLength={600}
            placeholder="Explain how a reviewer can confirm ownership of this specific app."
          />
        </label>
        <p>
          Never include passwords, private keys or sign-in codes. A screenshot
          alone is insufficient.
        </p>
        <button className={button}>Send evidence</button>
      </OwnershipForm>
    </>
  );
}

function Review({ item }: { item: Check }) {
  return (
    <OwnershipForm op="review" slug={item.slug} id={item.id}>
      <input type="hidden" name="claim" value={String(item.claim)} />
      <label className="flex items-start gap-2">
        <input className="mt-1" type="checkbox" name="confirmed" />I
        independently confirmed the listing, publisher and claimant’s ownership.
        Approval grants{" "}
        {item.claim ? "full control of the app" : "verified status"}.
      </label>
      <label>
        Feedback for the developer
        <textarea
          required
          name="reason"
          minLength={3}
          maxLength={600}
          className={field}
        />
      </label>
      <div className="flex gap-4">
        <button className={button} name="decision" value="APPROVED">
          Approve ownership
        </button>
        <button
          className="font-medium text-red-800"
          name="decision"
          value="REJECTED"
        >
          Reject
        </button>
      </div>
    </OwnershipForm>
  );
}

export async function Claims({
  review = false,
  params,
}: {
  review?: boolean;
  params: Promise<{ app?: string; page?: string }>;
}) {
  const { app, page } = await params;
  const n = page && /^[1-9][0-9]{0,4}$/.test(page) ? Number(page) : 1;
  const result = await loadWorkflow<Check[]>(
    "claims?review=" + review + "&page=" + n,
  );
  return (
    <Shell title={review ? "Ownership review" : "App ownership"}>
      {!result.ok ? (
        <p role="alert">{result.error}</p>
      ) : (
        <>
          {!review && app && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(app) && (
            <section className="grid gap-3 rounded-xl bg-slate-100 p-5">
              <h2 className="font-semibold">Verify {app}</h2>
              <p>
                Enter the public store link. For apps without a supported store
                listing, leave it blank to request manual review.
              </p>
              <OwnershipForm key={app} op="start" slug={app}>
                <label>
                  Store URL
                  <input
                    name="store_url"
                    type="url"
                    maxLength={1000}
                    className={field}
                  />
                </label>
                <button className={button}>Start ownership check</button>
              </OwnershipForm>
            </section>
          )}
          {result.data.length === 0 && (
            <p>
              {review
                ? "No pending reviews."
                : "Start from a public app or your published apps."}
            </p>
          )}
          {result.data.map((item) => (
            <article
              className="grid gap-4 rounded-xl border border-slate-200 p-5"
              key={item.id}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={"/apps/" + item.slug}
                  className="text-lg font-semibold underline"
                >
                  {item.name}
                </Link>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-sm">
                  {labels[item.status]}
                </span>
              </div>
              <p className="text-sm text-slate-700">
                {item.claimant} ({item.developer}) · {item.store}{" "}
                {item.external_id} {item.publisher} ·{" "}
                {item.matched
                  ? "Store matched"
                  : "Listing needs independent confirmation"}
              </p>
              {item.method && (
                <p className="whitespace-pre-line text-sm">
                  {item.method} · {item.evidence ?? item.site}
                </p>
              )}
              {item.reason && <p>Feedback: {item.reason}</p>}
              {review ? <Review item={item} /> : <OwnerSteps item={item} />}
            </article>
          ))}
          <nav className="flex gap-4 underline">
            {n > 1 && <Link href={"?page=" + (n - 1)}>Previous checks</Link>}
            {result.data.length === 20 && (
              <Link href={"?page=" + (n + 1)}>More checks</Link>
            )}
          </nav>
        </>
      )}
    </Shell>
  );
}
