import Link from "next/link";
import type { ReactNode } from "react";

export function Shell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto grid max-w-2xl gap-6 px-6 py-12 break-words">
      <nav className="flex flex-wrap gap-5 text-sm font-medium underline underline-offset-4">
        <Link prefetch={false} href="/profile">
          Your profile
        </Link>
        <Link prefetch={false} href="/dashboard/developer">
          Developer profile
        </Link>
        <Link prefetch={false} href="/dashboard/developer/apps">
          Your submissions
        </Link>
        <Link prefetch={false} href="/apps">
          Catalog
        </Link>
        <Link prefetch={false} href="/dashboard/sponsorships">
          Sponsorships
        </Link>
        <Link prefetch={false} href="/dashboard/subscriptions">
          Subscriptions
        </Link>
      </nav>
      <Link
        className="text-sm underline"
        href="/dashboard/notifications"
        prefetch={false}
      >
        Sponsorship notices
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {children}
    </main>
  );
}
