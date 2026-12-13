import { loadWorkflow } from "../_workflow/service";

type Totals = {
  impressions: number;
  clicks: number;
  ctr: number | null;
  live: string | null;
};
export async function Report({ id }: { id: string }) {
  const result = await loadWorkflow<Totals>("sponsorships/" + id + "/report");
  if (!result.ok)
    return <p role="alert">Reporting is temporarily unavailable.</p>;
  const stats = result.data;
  return (
    <section
      aria-label="Campaign performance"
      className="rounded-2xl border border-slate-200 p-5"
    >
      <h2 className="text-lg font-semibold">
        {stats.live ? "Eligible for rotation" : "Outside rotation"}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        All approved versions · sponsored placements only
      </p>
      <dl className="mt-5 grid grid-cols-3 gap-2">
        {[
          ["Impressions", stats.impressions.toLocaleString("en-US")],
          ["Clicks", stats.clicks.toLocaleString("en-US")],
          [
            "Click rate",
            stats.ctr == null ? "—" : Number(stats.ctr).toFixed(2) + "%",
          ],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd className="text-xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-slate-600">
        An impression requires at least half the card on screen for one second.
        Click rate appears after the first impression.
      </p>
    </section>
  );
}
