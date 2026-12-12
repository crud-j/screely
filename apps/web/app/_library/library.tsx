import Link from "next/link";
import { readSession } from "../_identity/session";
import { loadWorkflow } from "../_workflow/service";
import { updateLibrary } from "./actions";

type Item = { slug: string; name: string; summary: string; position: number };
export type Collection = {
  id: string;
  name: string;
  description: string;
  shared: boolean;
  curated: boolean;
  apps: Item[];
};
type Library = {
  favorites: Item[];
  collections: Collection[];
  moderator: boolean;
};
const field = "w-full rounded-md border border-slate-300 p-2.5";
const button =
  "rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white";

function Favorite({
  slug,
  saved,
  from,
}: {
  slug: string;
  saved: boolean;
  from: string;
}) {
  return (
    <form action={updateLibrary}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="from" value={from} />
      <button
        name="action"
        value={saved ? "unfavorite" : "favorite"}
        className={button}
      >
        {saved ? "Remove favorite" : "Add to favorites"}
      </button>
    </form>
  );
}

export async function SaveApp({ slug }: { slug: string }) {
  const session = await readSession();
  if (!session.accessToken && !session.refreshToken)
    return (
      <Link className="font-medium underline" href="/sign-in">
        Sign in to save this app
      </Link>
    );
  const library = await loadWorkflow<Library>("library");
  if (!library.ok) return <p role="alert">{library.error}</p>;
  const available = library.data.collections.filter(
    (c) => !c.apps.some((a) => a.slug === slug),
  );
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Favorite
        slug={slug}
        saved={library.data.favorites.some((f) => f.slug === slug)}
        from="app"
      />
      {available.length > 0 && (
        <form action={updateLibrary} className="flex flex-wrap gap-2">
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="from" value="app" />
          <select
            aria-label="Collection"
            className="max-w-60 rounded-md border px-2 py-2"
            name="collection"
          >
            {available.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button className={button} name="action" value="add">
            Add to collection
          </button>
        </form>
      )}
      <Link href="/dashboard/collections" className="underline">
        My collections
      </Link>
    </div>
  );
}

function Editor({
  item,
  moderator,
}: {
  item?: Collection;
  moderator: boolean;
}) {
  return (
    <form action={updateLibrary} className="grid gap-3">
      <input type="hidden" name="collection" value={item?.id ?? ""} />
      <label>
        Collection name
        <input
          required
          name="name"
          maxLength={100}
          className={field}
          defaultValue={item?.name}
        />
      </label>
      <label>
        Description
        <textarea
          name="description"
          maxLength={500}
          className={field}
          defaultValue={item?.description}
        />
      </label>
      <label>
        <input type="checkbox" name="shared" defaultChecked={item?.shared} />{" "}
        Share publicly
      </label>
      {moderator && (
        <label>
          <input
            type="checkbox"
            name="curated"
            defaultChecked={item?.curated}
          />{" "}
          Mark as curated
        </label>
      )}
      <button name="action" value={item ? "edit" : "create"} className={button}>
        {item ? "Save changes" : "Create collection"}
      </button>
    </form>
  );
}

export async function LibraryPage({
  favorites = false,
  error,
}: {
  favorites?: boolean;
  error: boolean;
}) {
  const result = await loadWorkflow<Library>("library");
  return (
    <main className="mx-auto grid max-w-3xl gap-7 px-6 py-12">
      <nav className="flex flex-wrap gap-4 underline">
        <Link href="/apps">All apps</Link>
        <Link href="/dashboard/favorites">Favorites</Link>
        <Link href="/dashboard/collections">My collections</Link>
        <Link href="/collections">Public collections</Link>
      </nav>
      <h1 className="text-4xl font-semibold">
        {favorites ? "Favorites" : "My collections"}
      </h1>
      {error && (
        <p role="alert">
          Couldn’t save that change. Check your library and try again.
        </p>
      )}
      {!result.ok ? (
        <p role="alert">{result.error}</p>
      ) : favorites ? (
        <>
          {!result.data.favorites.length && (
            <p>You haven’t saved any apps yet.</p>
          )}
          {result.data.favorites.map((app) => (
            <article key={app.slug} className="grid gap-3 border-t py-4">
              <Link
                href={"/apps/" + app.slug}
                className="text-xl font-medium underline"
              >
                {app.name}
              </Link>
              <p>{app.summary}</p>
              <Favorite from="favorites" slug={app.slug} saved />
            </article>
          ))}
        </>
      ) : (
        <>
          <Editor moderator={result.data.moderator} />
          {result.data.collections.map((c) => (
            <article
              className="grid gap-4 rounded-xl border border-slate-300 p-5"
              key={c.id}
            >
              <h2 className="text-2xl font-semibold">{c.name}</h2>
              <p>{c.description}</p>
              {c.shared ? (
                <Link className="underline" href={"/collections/" + c.id}>
                  View public collection
                </Link>
              ) : (
                <p>Private</p>
              )}
              {!c.apps.length && <p>Add apps from their detail pages.</p>}
              {c.apps.map((a) => (
                <form
                  action={updateLibrary}
                  key={a.slug}
                  className="flex flex-wrap items-center gap-3 border-t pt-3"
                >
                  <input type="hidden" name="collection" value={c.id} />
                  <input type="hidden" name="slug" value={a.slug} />
                  <Link
                    className="mr-auto font-medium underline"
                    href={"/apps/" + a.slug}
                  >
                    {a.name}
                  </Link>
                  <label>
                    Position{" "}
                    <input
                      type="number"
                      required
                      name="position"
                      defaultValue={a.position}
                      min={1}
                      max={9999}
                      className="w-20 rounded-md border p-1"
                    />
                  </label>
                  <button name="action" value="add">
                    Update order
                  </button>
                  <button name="action" value="remove" className="text-red-800">
                    Remove
                  </button>
                </form>
              ))}
              <details>
                <summary className="cursor-pointer font-medium">
                  Edit collection
                </summary>
                <Editor item={c} moderator={result.data.moderator} />
              </details>
              <details>
                <summary className="cursor-pointer text-red-800">
                  Delete collection
                </summary>
                <form action={updateLibrary}>
                  <input type="hidden" name="collection" value={c.id} />
                  <button
                    name="action"
                    value="delete"
                    className="mt-3 rounded-md border p-2"
                  >
                    Confirm deletion
                  </button>
                </form>
              </details>
            </article>
          ))}
        </>
      )}
    </main>
  );
}
