import { Claims } from "../../../_ownership/claims";
export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ app?: string; page?: string }>;
}) {
  return <Claims params={searchParams} />;
}
