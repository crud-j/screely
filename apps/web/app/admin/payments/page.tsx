import Link from "next/link";
import { Shell } from "../../_workflow/shell";
import { loadWorkflow } from "../../_workflow/service";
import { SponsorForm } from "../../_sponsor/form";
import { button, field } from "../../_sponsor/cards";
type Payment = {
  id: string;
  order_id: string;
  cents: number;
  currency: string;
  status: string;
  refunded_at: string | null;
  simulated: string | null;
  polar: boolean;
  refund_pending: boolean;
};
export default async function Payments({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const res = await loadWorkflow<Payment[]>("admin/payments?page=" + page);
  return (
    <Shell title="Payment simulator">
      {!res.ok ? (
        <p role="alert">{res.error}</p>
      ) : (
        <>
          <p>Simulated payments only. Administrator testing only.</p>
          <SponsorForm action="reconcile">
            <button className={button}>Reconcile missing outcomes</button>
          </SponsorForm>
          {res.data.map((t) => (
            <article key={t.id} className="grid gap-4 rounded-xl border p-4">
              <h2 className="font-semibold">
                ${t.cents / 100} {t.currency} ·{" "}
                {t.refunded_at ? "REFUNDED" : t.status}
              </h2>
              <p className="text-sm">Order {t.order_id}</p>
              {t.polar && (
                <p>
                  Historical sandbox order ·{" "}
                  {t.status === "PROCESSING" ||
                  (t.refund_pending && !t.refunded_at)
                    ? "Pending review"
                    : "Read only"}
                </p>
              )}
              {!t.polar &&
                t.status === "PROCESSING" &&
                (t.simulated ? (
                  <p>Awaiting reconciliation · {t.simulated}</p>
                ) : (
                  <SponsorForm action="outcome" id={t.id}>
                    <input
                      type="hidden"
                      name="key"
                      value={crypto.randomUUID()}
                    />
                    <label>
                      <input type="checkbox" name="delay" /> Hold callback for
                      reconciliation
                    </label>
                    <button className={button} name="result" value="PAID">
                      Confirm payment
                    </button>
                    <button
                      className="w-fit underline"
                      name="result"
                      value="DECLINED"
                    >
                      Decline payment
                    </button>
                  </SponsorForm>
                ))}
              {!t.polar &&
                t.status === "PAID" &&
                !t.refunded_at &&
                !t.refund_pending && (
                  <details>
                    <summary className="cursor-pointer">
                      Issue full refund
                    </summary>
                    <SponsorForm action="refund" id={t.id}>
                      <label>
                        Reason
                        <input
                          name="reason"
                          required
                          maxLength={300}
                          className={field}
                        />
                      </label>
                      <button className={button}>Refund and release now</button>
                    </SponsorForm>
                  </details>
                )}
            </article>
          ))}
          {page > 1 && (
            <Link href={"?page=" + (page - 1)}>Previous attempts</Link>
          )}
          {res.data.length === 20 && (
            <Link href={"?page=" + (page + 1)}>More attempts</Link>
          )}
        </>
      )}
    </Shell>
  );
}
