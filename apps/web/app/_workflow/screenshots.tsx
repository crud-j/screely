import Image from "next/image";
import { loadWorkflow } from "./service";
import { mediaAction } from "./media-actions";
import type { Shot } from "../apps/catalog";
export type MediaParams = {
  searchParams: Promise<{ app?: string; error?: string; done?: string }>;
};
export function Notice({ error, done }: { error?: string; done?: string }) {
  return error ? (
    <p role="alert" className="text-red-800">
      {error === "png"
        ? "Use a non-interlaced 8-bit RGB or RGBA PNG, up to 2 MiB and 2.5 megapixels."
        : "Change unavailable. Check permissions and refresh before retrying."}
    </p>
  ) : done ? (
    <p role="status" className="text-teal-800">
      Changes saved.
    </p>
  ) : null;
}
export async function Screenshots({ app }: { app?: string }) {
  const result = await loadWorkflow<
    (Shot & { visible: boolean; status: string; app: string })[]
  >("media?" + (app ? "slug=" + encodeURIComponent(app) : "review=true"));
  if (!result.ok) return <p role="alert">{result.error}</p>;
  return (
    <section className="grid gap-5">
      <h2 className="text-2xl font-semibold">
        {app ? "Screenshots" : "Screenshot review"}
      </h2>
      {!result.data.length && (
        <p>{app ? "No screenshots yet." : "No images awaiting review."}</p>
      )}
      {result.data.map((s) => (
        <article key={s.id} className="grid gap-3 rounded-xl border p-4">
          <a
            href={"/media/" + s.id + "?preview=1"}
            target="_blank"
            rel="noreferrer"
          >
            <Image
              unoptimized
              src={"/media/" + s.id + "?preview=1&thumb=1"}
              alt={s.alt}
              width={s.width}
              height={s.height}
              className="max-h-64 w-full bg-slate-50 object-contain"
            />
          </a>
          <h3 className="font-semibold">
            {s.app} · {s.alt}
          </h3>
          <p>{s.description}</p>
          <p className="text-sm">
            {s.platform} · {s.device} · {s.width} × {s.height} · Source:{" "}
            {s.source}
          </p>
          {app && (
            <p>
              {s.status} · {s.visible ? "Visible when approved" : "Hidden"}
              {s.is_primary ? " · Primary" : ""}
            </p>
          )}
          <form
            action={mediaAction}
            className="flex flex-wrap items-center gap-3 text-sm [&_button]:rounded-md [&_button]:border [&_button]:px-3 [&_button]:py-2"
          >
            <input type="hidden" name="image" value={s.id} />
            <input type="hidden" name="app" value={s.app} />
            {app ? (
              <>
                <label>
                  Position{" "}
                  <input
                    type="number"
                    name="position"
                    className="w-16 rounded border p-2"
                    defaultValue={s.position}
                    min={1}
                    max={999}
                  />
                </label>
                <button name="action" value="order">
                  Update order
                </button>
                <button name="action" value="primary">
                  Make primary
                </button>
                <button name="action" value={s.visible ? "hide" : "show"}>
                  {s.visible ? "Hide" : "Show"}
                </button>
                <button name="action" value="remove" className="text-red-800">
                  Remove image
                </button>
              </>
            ) : (
              <>
                <button name="action" value="approve">
                  Approve screenshot
                </button>
                <button name="action" value="reject">
                  Reject screenshot
                </button>
              </>
            )}
          </form>
        </article>
      ))}
    </section>
  );
}
