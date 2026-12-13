import { Campaigns } from "../../_sponsor/cards";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  return <Campaigns page={Number((await searchParams).page) || 1} />;
}
