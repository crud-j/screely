import { Shell } from "../../_workflow/shell";
import {
  Screenshots,
  Notice,
  type MediaParams,
} from "../../_workflow/screenshots";
import { mediaAction } from "../../_workflow/media-actions";
import { loadWorkflow } from "../../_workflow/service";
import { getTerms } from "../../apps/catalog";
export default async function Page({ searchParams }: MediaParams) {
  const queue =
    await loadWorkflow<
      { slug: string; name: string; summary: string; description: string }[]
    >("publication");
  if (!queue.ok)
    return (
      <Shell title="Publication">
        <p role="alert">{queue.error}</p>
      </Shell>
    );
  const terms = await getTerms();
  return (
    <Shell title="Publication">
      <Notice {...await searchParams} />
      <h2 className="text-2xl font-semibold">Approved apps</h2>
      {!queue.data.length && <p>No approved apps awaiting publication.</p>}
      {queue.data.map((a) => (
        <form
          key={a.slug}
          action={mediaAction}
          className="grid gap-3 rounded-xl border p-4"
        >
          <input type="hidden" name="app" value={a.slug} />
          <h3 className="font-semibold">
            {a.name} · {a.slug}
          </h3>
          <p>{a.summary}</p>
          <p>{a.description}</p>
          <button
            name="action"
            value="publish"
            className="rounded-lg bg-slate-950 p-3 text-white"
          >
            Publish app
          </button>
        </form>
      ))}
      <Screenshots />
      <h2 className="text-2xl font-semibold">Categories, tags and platforms</h2>
      <p>
        Choose a type and a new slug to create a label. Reuse a slug to rename
        its label.
      </p>
      <form
        action={mediaAction}
        className="grid gap-3 [&_input]:block [&_input]:w-full [&_input]:rounded-md [&_input]:border [&_input]:p-2"
      >
        <select aria-label="Type" name="kind" className="rounded-md border p-2">
          <option value="category">Category</option>
          <option value="tag">Tag</option>
          <option value="platform">Platform</option>
        </select>
        <label>
          Slug
          <input
            required
            name="slug"
            maxLength={80}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
          />
        </label>
        <label>
          Label
          <input required name="name" maxLength={80} />
        </label>
        <button
          name="action"
          value="term"
          className="rounded-lg bg-slate-950 p-3 text-white"
        >
          Save label
        </button>
      </form>
      {terms.status === "ok" && (
        <ul>
          {terms.data.map((t) => (
            <li key={t.kind + t.slug}>
              {t.kind} / {t.slug} — {t.name}
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}
