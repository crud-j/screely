import Link from "next/link";
import { Shell } from "../../_workflow/shell";
import { loadWorkflow } from "../../_workflow/service";
import { SponsorForm } from "../../_sponsor/form";
import { Time } from "../../_sponsor/calendar";

const labels = {
  offer: "Placement reserved",
  declined: "Payment declined",
  paid: "Payment confirmed",
  refunded: "Full refund issued",
  expired: "Booking expired",
  renewal: "Renewal priority open",
};
type Notice = {
  id: string;
  kind: keyof typeof labels;
  deadline: string | null;
  campaign: string;
  placement: string;
  created_at: string;
  read_at: string | null;
  status: string;
};
export default async function Notices({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const result = await loadWorkflow<Notice[]>("notifications?page=" + page);
  return (
    <Shell title="Sponsorship notices">
      {!result.ok ? (
        <p role="alert">{result.error}</p>
      ) : (
        <>
          {!result.data.length && <p>No notices to show.</p>}
          {result.data.map((n) => (
            <article key={n.id} className="grid gap-2 rounded-xl border p-4">
              <h2 className="font-semibold">
                {labels[n.kind]}
                {!n.read_at && (
                  <span className="ml-2 text-sm text-teal-800">Unread</span>
                )}
              </h2>
              <small>
                <Time value={n.created_at} />
              </small>
              <p>Current status · {n.status}</p>
              {n.deadline &&
                ((n.kind === "renewal" && n.status === "PAID") ||
                  (n.status === "HELD" &&
                    ["offer", "declined"].includes(n.kind))) && (
                  <p>
                    Deadline <Time value={n.deadline} />
                  </p>
                )}
              <Link
                className="underline"
                href={
                  "/dashboard/sponsorships/" +
                  n.campaign +
                  "#term-" +
                  n.placement
                }
              >
                View booking
              </Link>
              {!n.read_at && (
                <SponsorForm id={n.id} action="read">
                  <button className="w-fit underline">Mark as read</button>
                </SponsorForm>
              )}
            </article>
          ))}
          {page > 1 && (
            <Link href={"?page=" + (page - 1)}>Previous notices</Link>
          )}
          {result.data.length === 30 && (
            <Link href={"?page=" + (page + 1)}>More notices</Link>
          )}
        </>
      )}
    </Shell>
  );
}
