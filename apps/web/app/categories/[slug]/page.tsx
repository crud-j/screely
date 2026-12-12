import { Browse, type Search } from "../../apps/browse";
import { getTerms } from "../../apps/catalog";
import { seo } from "../../_server/seo";
export const dynamic = "force-dynamic";
type Props = Search & { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const terms = await getTerms();
  const term =
    terms.status === "ok" &&
    terms.data.find((t) => t.kind === "category" && t.slug === slug);
  return term
    ? seo(
        term.name + " apps | Screely",
        "Browse " + term.name + " applications.",
        "/categories/" + slug,
      )
    : { robots: { index: false } };
}
export default async function Page({ params, searchParams }: Props) {
  return (
    <Browse
      searchParams={searchParams}
      kind="category"
      slug={(await params).slug}
    />
  );
}
