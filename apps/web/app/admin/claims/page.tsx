import { Claims } from "../../_ownership/claims";
export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  return <Claims params={searchParams} review />;
}
