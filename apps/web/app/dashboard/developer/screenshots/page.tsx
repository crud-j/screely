import { notFound } from "next/navigation";
import {
  Screenshots,
  Notice,
  type MediaParams,
} from "../../../_workflow/screenshots";
import { mediaAction } from "../../../_workflow/media-actions";
import { Shell } from "../../../_workflow/shell";
export default async function Page({ searchParams }: MediaParams) {
  const { app, error, done } = await searchParams;
  if (typeof app !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(app))
    notFound();
  return (
    <Shell title={"Images for " + app}>
      <Notice error={error} done={done} />
      <form
        action={mediaAction}
        className="grid gap-4 text-sm [&_input]:block [&_input]:w-full [&_input]:rounded-md [&_input]:border [&_input]:p-2"
      >
        <input type="hidden" name="app" value={app} />
        <p>
          Up to 12 non-interlaced RGB or RGBA PNGs, 8-bit, 2 MiB and 2.5
          megapixels each. New images require review.
        </p>
        <label>
          Screenshot PNG
          <input type="file" name="png" accept="image/png" required />
        </label>
        <label>
          Alternative text
          <input name="alt" maxLength={180} required />
        </label>
        <label>
          Description
          <input name="description" maxLength={500} />
        </label>
        <label>
          Source
          <input name="source" maxLength={200} required />
        </label>
        <label>
          Platform
          <input name="platform" maxLength={80} required />
        </label>
        <label>
          Device
          <input name="device" maxLength={80} required />
        </label>
        <button
          name="action"
          value="upload"
          className="rounded-lg bg-slate-950 p-3 text-white"
        >
          Upload screenshot
        </button>
      </form>
      <Screenshots app={app} />
    </Shell>
  );
}
