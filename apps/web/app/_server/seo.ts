import type { Metadata } from "next";
export const origin = new URL(
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
).origin;
export const indexable =
  process.env.NEXT_PUBLIC_INDEXING === "enabled" &&
  origin.startsWith("https://") &&
  !origin.endsWith(".workers.dev");
export function seo(
  title: string,
  description: string,
  path: string,
  image?: string | null,
): Metadata {
  const url = new URL(path, origin).href;
  const images = image ? [new URL("/media/" + image, origin).href] : undefined;
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: indexable, follow: indexable },
    openGraph: {
      type: "website",
      siteName: "Screely",
      url,
      title,
      description,
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title,
      description,
      images,
    },
  };
}
