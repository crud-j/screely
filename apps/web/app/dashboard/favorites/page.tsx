import { LibraryPage } from "../../_library/library";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return <LibraryPage favorites={true} error={!!(await searchParams).error} />;
}
