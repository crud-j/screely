import Directory from "../apps/directory";
import { seo } from "../_server/seo";
export const dynamic = "force-dynamic";
export const metadata = seo(
  "Tags | Screely",
  "Explore applications by tag.",
  "/tags",
);
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  return (
    <Directory kind="tag" title="Tags" q={typeof q === "string" ? q : ""} />
  );
}
