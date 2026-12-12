import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-5xl font-semibold tracking-tight">Screely</h1>
      <p className="text-lg text-slate-600">
        Application discovery and design references.
      </p>
      <Link
        href="/profile"
        prefetch={false}
        className="w-fit font-medium underline"
      >
        Your profile
      </Link>
    </main>
  );
}
