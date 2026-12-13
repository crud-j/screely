import Link from "next/link";
import { plans, button } from "../_sponsor/cards";
export const dynamic = "force-dynamic";
export default async function Pricing() {
  const prices = await plans();
  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-6 py-16">
      <Link href="/apps" className="underline">
        Screely catalog
      </Link>
      <h1 className="text-4xl font-semibold tracking-tight">
        Sponsor your app
      </h1>
      <p className="max-w-2xl">
        Promote a verified app in the public catalog. Three cards rotate among
        up to nine apps. Every plan includes your headline, one approved
        screenshot and the same reporting.
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        {prices.map((p) => (
          <article
            className="grid gap-4 rounded-2xl border border-slate-200 p-6"
            key={p.plan}
          >
            <h2 className="text-xl font-semibold">{p.plan}</h2>
            <p>
              <strong className="text-4xl">${p.cents / 100}</strong>{" "}
              {p.currency} / reserved month
            </p>
            <p>Rotation weight {p.weight}×</p>
          </article>
        ))}
      </div>
      {!prices.length ? (
        <p role="alert">Plans unavailable.</p>
      ) : (
        <Link href="/dashboard/sponsorships/new" className={button}>
          Choose a verified app
        </Link>
      )}
      <p>
        Weights affect selection and order. No position or impression count is
        guaranteed. Pay within 24 hours of approval and reservation. Each
        renewal requires a new booking. Test checkout only.
      </p>
    </main>
  );
}
