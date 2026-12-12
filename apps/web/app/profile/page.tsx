import Link from "next/link";
import { redirect } from "next/navigation";
import { getProfile } from "../_identity/provider";
import { readSession } from "../_identity/session";
import { signOut } from "./actions";

export default async function ProfilePage() {
  const { accessToken, refreshToken } = await readSession();
  if (!accessToken) redirect(refreshToken ? "/profile/renew" : "/sign-in");

  const result = await getProfile(accessToken);
  if (result.status === "invalid") redirect("/sign-in");

  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-6 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Your profile</h1>
      {result.status === "ok" ? (
        <dl className="space-y-3 text-sm">
          {result.data.display_name && (
            <div>
              <dt className="font-medium">Name</dt>
              <dd>{result.data.display_name}</dd>
            </div>
          )}
          <div>
            <dt className="font-medium">Account ID</dt>
            <dd className="break-all text-slate-700">{result.data.id}</dd>
          </div>
        </dl>
      ) : (
        <p role="alert" className="text-sm text-red-800">
          Your profile is temporarily unavailable. Refresh the page to try
          again.
        </p>
      )}
      <nav className="grid gap-2 text-sm font-medium underline underline-offset-4">
        <Link href="/dashboard/favorites">Favorites</Link>
        <Link href="/dashboard/collections">My collections</Link>
        <Link prefetch={false} href="/dashboard/developer">
          Developer dashboard
        </Link>
        <Link prefetch={false} href="/admin/submissions">
          Submission review
        </Link>
      </nav>
      <form action={signOut}>
        <button
          className="rounded-md border border-slate-400 px-4 py-2 font-medium"
          type="submit"
        >
          Sign out
        </button>
      </form>
    </main>
  );
}
