import Link from "next/link";
import { Shell } from "../../_workflow/shell";
import { loadWorkflow } from "../../_workflow/service";
import { SponsorForm } from "../../_sponsor/form";
import { Time } from "../../_sponsor/calendar";
import { button, field } from "../../_sponsor/cards";
import type { Booking } from "../../_sponsor/bookings";

type Receipt = Booking & {
  order_id: string | null;
  payment_status: string | null;
  next_plan: string | null;
  stopped: boolean;
  refunded_at: string | null;
};
export default async function Subscriptions({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const res = await loadWorkflow<Receipt[]>("subscriptions?page=" + page);
  return (
    <Shell title="Subscriptions">
      <p>Simulated payments only. No automatic charges.</p>
      {!res.ok ? (
        <p role="alert">{res.error}</p>
      ) : (
        <>
          {res.data.length === 0 && <p>No bookings on this page.</p>}
          {res.data.map((b) => (
            <article
              key={b.id}
              className="grid gap-3 rounded-2xl border p-5 text-sm"
            >
              <Link
                className="font-semibold underline"
                href={"/dashboard/sponsorships/" + b.campaign}
              >
                {b.plan} · ${b.cents / 100} {b.currency} · {b.status}
              </Link>
              <p>
                <Time value={b.starts} /> until <Time value={b.ends} />
              </p>
              {b.order_id && (
                <p>
                  Order {b.order_id} · {b.payment_status}
                </p>
              )}
              {b.polar && (
                <p>
                  Historical sandbox order ·{" "}
                  {b.payment_status === "PROCESSING" ||
                  (b.refund_pending && !b.refunded_at)
                    ? "Pending review"
                    : "Read only"}
                </p>
              )}
              {b.refunded_at && (
                <p>
                  Full refund confirmed <Time value={b.refunded_at} />
                </p>
              )}
              {b.status === "HELD" && b.deadline && (
                <>
                  <p>
                    Payment due <Time value={b.deadline} countdown />
                  </p>
                  {b.checkout_enabled ? (
                    <Link
                      className={button}
                      href={
                        "/dashboard/sponsorships/" +
                        b.campaign +
                        "/checkout?placement=" +
                        b.id
                      }
                    >
                      {b.payment_status === "DECLINED"
                        ? "Retry payment"
                        : "Test checkout"}
                    </Link>
                  ) : (
                    <p>Test checkout is unavailable.</p>
                  )}
                </>
              )}
              {!b.polar && b.status === "PAID" && (
                <>
                  <p>
                    {b.stopped
                      ? "Renewal stopped. Paid dates stay in place."
                      : "Next renewal plan · " + b.next_plan}
                  </p>
                  <SponsorForm action="change-plan" id={b.campaign}>
                    <label>
                      Plan for your next reservation
                      <select
                        name="plan"
                        className={field}
                        defaultValue={b.next_plan || b.plan}
                      >
                        {["Silver", "Gold", "Diamond"].map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </label>
                    <button className={button}>Save renewal plan</button>
                  </SponsorForm>
                  {!b.stopped && (
                    <SponsorForm action="cancel-renewal" id={b.campaign}>
                      <button className="underline">Stop renewal</button>
                    </SponsorForm>
                  )}
                </>
              )}
              {(!b.polar || b.payment_status === "DECLINED") &&
                ["HELD", "PAID", "WAITING"].includes(b.status) && (
                  <details>
                    <summary className="cursor-pointer">
                      Cancel this booking
                    </summary>
                    <SponsorForm action="cancel" id={b.campaign}>
                      <input name="placement" value={b.id} type="hidden" />
                      <p>
                        Before the start, you receive a full refund for paid
                        dates. After the start, this term continues until expiry
                        without a partial refund.
                      </p>
                      <button className={button}>Confirm cancellation</button>
                    </SponsorForm>
                  </details>
                )}
            </article>
          ))}
          {page > 1 && (
            <Link href={"?page=" + (page - 1)}>Previous bookings</Link>
          )}
          {res.data.length === 20 && (
            <Link href={"?page=" + (page + 1)}>More bookings</Link>
          )}
        </>
      )}
    </Shell>
  );
}
