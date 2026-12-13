import { Campaigns } from "../../_sponsor/cards";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  const { page, status } = await searchParams;
  return <Campaigns page={Math.max(1, Number(page) || 1)} status={status} />;
}
