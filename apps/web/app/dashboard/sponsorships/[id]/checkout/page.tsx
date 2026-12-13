import { Shell } from "../../../../_workflow/shell";
import { loadWorkflow } from "../../../../_workflow/service";
import { SponsorForm } from "../../../../_sponsor/form";
import { Time } from "../../../../_sponsor/calendar";
import { button } from "../../../../_sponsor/cards";
import type { Booking } from "../../../../_sponsor/bookings";
import { notFound } from "next/navigation";

export default async function Checkout({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placement?: string }>;
}) {
  const { id } = await params;
  const { placement } = await searchParams;
  if (!placement || !/^[a-f0-9-]{36}$/.test(placement)) notFound();
  const res = await loadWorkflow<Booking>("placements/" + placement);
  if (!res.ok)
    return (
      <Shell title="Test checkout">
        <p role="alert">{res.error}</p>
      </Shell>
    );
  const term = res.data;
  if (term.campaign !== id) notFound();
  return (
    <Shell title="Test checkout">
      <p className="rounded-xl bg-amber-100 p-4 text-amber-950">
        Test only. No real charges. Your reservation covers one term and does
        not renew automatically.
      </p>
      <h2 className="text-xl font-semibold">
        {term.plan} · ${term.cents / 100} {term.currency}
      </h2>
      <p>
        <Time value={term.starts} /> until <Time value={term.ends} />
      </p>
      {term.polar_enabled &&
        (term.status === "HELD" || term.polar_pending) &&
        term.deadline && (
          <SponsorForm action="polar" id={id}>
            <input type="hidden" name="placement" value={placement} />
            <input type="hidden" name="key" value={crypto.randomUUID()} />
            <p>
              Use test details only. Polar confirms the payment before the
              placement goes live.
            </p>
            <button className={button}>
              {term.polar_pending ? "Resume" : "Continue to"} Polar sandbox
            </button>
          </SponsorForm>
        )}
      {term.status === "HELD" && term.deadline ? (
        <SponsorForm action="checkout" id={id}>
          <input type="hidden" name="placement" value={placement} />
          <input type="hidden" name="key" value={crypto.randomUUID()} />
          <p>
            An administrator confirms simulated payments. Submit by{" "}
            <Time value={term.deadline} countdown />
          </p>
          <button className={button}>Submit simulated payment</button>
        </SponsorForm>
      ) : (
        <p>Booking status · {term.status}</p>
      )}
    </Shell>
  );
}
