import { loadWorkflow } from "../_workflow/service";
import { button } from "./cards";
import { SponsorForm } from "./form";
import { Calendar, Time } from "./calendar";
import Link from "next/link";

export type Booking = {
  id: string;
  campaign: string;
  status: string;
  plan: string;
  cents: number;
  currency: string;
  starts: string;
  ends: string;
  deadline: string | null;
  renewable: boolean;
  checkout_enabled: boolean;
  polar_pending?: boolean;
  polar?: boolean;
  refund_pending?: boolean;
};
export async function Bookings({
  id,
  approved,
}: {
  id: string;
  approved: boolean;
}) {
  const result = await loadWorkflow<Booking[]>(
    "sponsorships/" + id + "/reservations",
  );
  if (!result.ok) return <p role="alert">{result.error}</p>;
  return (
    <section className="my-6 grid gap-5">
      <h2 className="text-xl font-semibold">Placement dates</h2>
      {result.data.map((b) => (
        <article
          key={b.id}
          id={"term-" + b.id}
          className="grid gap-3 rounded-xl border p-4"
        >
          <strong>
            {b.plan} · ${b.cents / 100} {b.currency} · {b.status}
          </strong>
          <p>
            <Time value={b.starts} /> until <Time value={b.ends} />
          </p>
          {b.status === "HELD" && b.deadline && (
            <p>
              Checkout deadline <Time value={b.deadline} countdown />
              {approved && b.checkout_enabled ? (
                <Link
                  className="block underline mt-2"
                  href={
                    "/dashboard/sponsorships/" +
                    id +
                    "/checkout?placement=" +
                    b.id
                  }
                >
                  Test checkout
                </Link>
              ) : (
                <span className="block">Test checkout is unavailable.</span>
              )}
            </p>
          )}
          {b.status === "WAITING" && (
            <SponsorForm action="leave" id={id}>
              <input name="placement" type="hidden" value={b.id} />
              <button className={button}>Leave waitlist</button>
            </SponsorForm>
          )}
          {b.status === "PAID" && (
            <p>
              Renewal priority{" "}
              <Time
                value={new Date(
                  Date.parse(b.ends) - 8 * 86400000,
                ).toISOString()}
              />{" "}
              until{" "}
              <Time
                value={new Date(Date.parse(b.ends) - 86400000).toISOString()}
              />
            </p>
          )}
          {b.renewable && approved && (
            <SponsorForm action="renew" id={id}>
              <input name="placement" type="hidden" value={b.id} />
              <input name="key" type="hidden" value={crypto.randomUUID()} />
              <label>
                <input type="checkbox" name="wait" /> Join the waitlist if full
              </label>
              <button className={button}>Reserve next month</button>
            </SponsorForm>
          )}
        </article>
      ))}
      {approved ? (
        <Calendar id={id} bookings={result.data} token={crypto.randomUUID()} />
      ) : (
        <p>
          Reservations require verified ownership and an approved card with a
          visible screenshot.
        </p>
      )}
    </section>
  );
}
