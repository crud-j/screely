import Link from "next/link";
import Image from "next/image";
import { loadWorkflow } from "../_workflow/service";
import { fetchApi } from "../_server/api";
import { Shell } from "../_workflow/shell";
import { SponsorForm } from "./form";

export const field =
  "block mt-1 rounded-lg w-full px-3 py-2 border border-slate-300 bg-white text-slate-950";
export const button =
  "rounded-lg bg-slate-950 px-4 py-2.5 font-medium text-white w-fit hover:bg-teal-800";
export type Plan = {
  plan: string;
  cents: number;
  weight: number;
  currency: string;
};
export type Card = {
  id: string;
  plan: string;
  name: string;
  slug: string;
  developer: string;
  version: string;
  headline: string;
  image: string | null;
  status: string;
  reason: string | null;
  verified: boolean;
};
export async function plans(): Promise<Plan[]> {
  try {
    const r = await fetchApi("/api/v1/pricing-plans");
    return r.ok ? await r.json() : [];
  } catch {
    return [];
  }
}
export async function Editor({ slug, card }: { slug: string; card?: Card }) {
  const media = await loadWorkflow<
    { id: string; visible: boolean; status: string; alt: string }[]
  >("media?slug=" + encodeURIComponent(slug));
  const prices = await plans();
  if (!media.ok) return <p role="alert">{media.error}</p>;
  const eligible = media.data.filter(
    (s) => s.visible && s.status === "APPROVED",
  );
  if (!eligible.length)
    return (
      <Link
        href={"/dashboard/developer/screenshots?app=" + slug}
        className="underline"
      >
        Add a visible, approved screenshot first
      </Link>
    );
  if (!prices.length) return <p role="alert">Plans unavailable.</p>;
  return (
    <SponsorForm action="card" id={card?.id}>
      <input type="hidden" name="slug" value={slug} />
      {card ? (
        <input type="hidden" name="plan" value={card.plan} />
      ) : (
        <label>
          Monthly plan
          <select className={field} name="plan">
            {prices.map((p) => (
              <option key={p.plan} value={p.plan}>
                {p.plan} · ${p.cents / 100} {p.currency}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Promotional headline
        <input
          name="headline"
          className={field}
          maxLength={100}
          defaultValue={card?.headline}
          required
        />
      </label>
      <fieldset>
        <legend>Choose one approved screenshot</legend>
        <div className="mt-3 flex flex-wrap gap-4">
          {eligible.map((s) => (
            <label
              key={s.id}
              className="grid w-28 gap-2 rounded-xl border p-2 has-checked:border-teal-800"
            >
              <Image
                unoptimized
                src={"/media/" + s.id + "?thumb=1"}
                width={96}
                height={150}
                alt={s.alt}
                className="h-36 object-contain"
              />
              <input
                type="radio"
                name="image"
                value={s.id}
                required
                defaultChecked={s.id === card?.image}
                aria-label={s.alt}
              />
            </label>
          ))}
        </div>
      </fieldset>
      <button className={button}>Submit card for review</button>
      <p>You can reserve dates after approval. No payment is due now.</p>
    </SponsorForm>
  );
}

export function Preview({
  card,
  review = false,
}: {
  card: Card;
  review?: boolean;
}) {
  return (
    <article className="grid gap-4 rounded-xl border border-slate-200 p-5">
      <div className="flex gap-4">
        {card.image ? (
          <Image
            unoptimized
            src={"/media/" + card.image + "?thumb=1"}
            width={84}
            height={142}
            alt={"Screenshot of " + card.name}
            className="h-36 rounded-lg object-contain"
          />
        ) : (
          <span>Image unavailable</span>
        )}
        <div className="grid content-start gap-2">
          <span className="text-xs font-medium text-slate-600">
            Sponsored · {card.plan}
          </span>
          <h2 className="text-lg font-semibold">{card.name}</h2>
          <p>{card.headline}</p>
          <p className="text-sm">
            {card.status}
            {!card.verified && " · Ownership required"}
          </p>
          {card.reason && <p>Feedback: {card.reason}</p>}
        </div>
      </div>
      {review ? (
        <SponsorForm action="review" id={card.id}>
          <input type="hidden" name="version" value={card.version} />
          <label>
            Feedback (required for rejection)
            <textarea className={field} name="reason" maxLength={600} />
          </label>
          <div className="flex gap-4">
            <button
              name="decision"
              value="APPROVED"
              disabled={!card.image || !card.verified}
              className={button}
            >
              Approve card
            </button>
            <button name="decision" value="REJECTED">
              Reject
            </button>
          </div>
        </SponsorForm>
      ) : (
        <Link
          className="text-sm underline"
          href={"/dashboard/sponsorships/" + card.id}
        >
          Campaign details
        </Link>
      )}
    </article>
  );
}

export async function Campaigns({
  review = false,
  page,
  status = "",
}: {
  review?: boolean;
  page: number;
  status?: string;
}) {
  const query = ["APPROVED", "PENDING", "REJECTED"].includes(status)
    ? "&status=" + status
    : "";
  const result = await loadWorkflow<Card[]>(
    "sponsorships?review=" + review + "&page=" + page + query,
  );
  return (
    <Shell title={review ? "Review sponsored cards" : "Sponsorships"}>
      {!review && (
        <div className="flex flex-wrap gap-4">
          <Link className={button} href="/dashboard/sponsorships/new">
            New campaign
          </Link>
          <Link className="self-center underline" href="/pricing">
            Compare plans
          </Link>
          <nav
            aria-label="Review status"
            className="flex w-full flex-wrap gap-4 text-sm"
          >
            {["", "APPROVED", "PENDING", "REJECTED"].map((s, i) => (
              <Link
                key={s}
                className="underline aria-[current=page]:font-bold"
                aria-current={s === status ? "page" : undefined}
                href={s ? "?status=" + s : "/dashboard/sponsorships"}
              >
                {["All", "Approved", "In review", "Rejected"][i]}
              </Link>
            ))}
          </nav>
        </div>
      )}
      {!result.ok ? (
        <p role="alert">{result.error}</p>
      ) : (
        <>
          {!result.data.length && (
            <p>
              {review ? "No cards awaiting review." : "No campaigns to show."}
            </p>
          )}
          {result.data.map((card) => (
            <Preview key={card.version} card={card} review={review} />
          ))}
          <nav className="flex gap-3 underline">
            {page > 1 && (
              <Link href={"?page=" + (page - 1) + query}>Previous</Link>
            )}
            {result.data.length === 20 && (
              <Link href={"?page=" + (page + 1) + query}>Next</Link>
            )}
          </nav>
        </>
      )}
    </Shell>
  );
}
