import { seo } from "./_server/seo";
export const metadata = seo(
  "Screely",
  "Discover applications and explore design references.",
  "/",
);
import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-5xl font-semibold tracking-tight">Screely</h1>
      <p className="text-lg text-slate-600">
        Application discovery and design references.
      </p>
      <nav
        aria-label="Main navigation"
        className="flex flex-wrap items-center gap-5"
      >
        <Link
          href="/apps"
          className="rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700"
        >
          Browse apps
        </Link>
        <Link
          href="/profile"
          prefetch={false}
          className="font-medium underline"
        >
          Your profile
        </Link>
        <Link href="/categories">Categories</Link>
        <Link href="/collections">Collections</Link>
      </nav>
    </main>
  );
}
