import Directory from "../apps/directory";
import { seo } from "../_server/seo";
export const dynamic = "force-dynamic";
export const metadata = seo(
  "Categories | Screely",
  "Explore applications by category.",
  "/categories",
);
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  return (
    <Directory
      kind="category"
      title="Categories"
      q={typeof q === "string" ? q : ""}
    />
  );
}
