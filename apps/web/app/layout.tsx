import type { Metadata } from "next";
import { origin, indexable } from "./_server/seo";
import type { ReactNode } from "react";
import "../styles/globals.css";

export const metadata: Metadata = {
  title: "Screely",
  metadataBase: new URL(origin),
  robots: { index: false, follow: indexable },
  description: "An application discovery and design reference platform.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
