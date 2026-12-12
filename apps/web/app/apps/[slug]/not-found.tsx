import Link from "next/link";

export default function AppNotFound() {
  return (
    <main className="mx-auto min-h-dvh max-w-4xl px-6 py-12 sm:px-10 sm:py-16">
      <h1 className="text-3xl font-semibold text-slate-950">App not found</h1>
      <Link
        href="/apps"
        className="mt-5 inline-block font-medium underline underline-offset-4"
      >
        Back to the catalog
      </Link>
    </main>
  );
}
