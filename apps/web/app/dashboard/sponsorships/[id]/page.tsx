import { notFound } from "next/navigation";
import { Shell } from "../../../_workflow/shell";
import { Editor, Preview, type Card } from "../../../_sponsor/cards";
import { loadWorkflow } from "../../../_workflow/service";
import { Bookings } from "../../../_sponsor/bookings";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/.test(id)) notFound();
  const data = await loadWorkflow<Card[]>("sponsorships/" + id);
  if (!data.ok)
    return (
      <Shell title="Campaign">
        <p role="alert">{data.error}</p>
      </Shell>
    );
  const current = data.data[0];
  return (
    <Shell title={current.name}>
      <Bookings
        id={id}
        approved={data.data.some(
          (c) => c.status === "APPROVED" && c.verified && !!c.image,
        )}
      />
      {data.data
        .filter((c) => c.status !== "OLD")
        .map((c) => (
          <Preview card={c} key={c.version} />
        ))}
      {current.status !== "PENDING" && current.verified && (
        <details>
          <summary className="mb-4 cursor-pointer underline">
            Edit promotion
          </summary>
          <Editor slug={current.slug} card={current} />
        </details>
      )}
    </Shell>
  );
}
