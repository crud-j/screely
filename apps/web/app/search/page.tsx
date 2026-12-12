import { redirect } from "next/navigation";
import type { Search } from "../apps/browse";
export default async function SearchPage({ searchParams }: Search) {
  const values = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams))
    if (typeof value === "string") values.set(key, value);
  redirect("/apps?" + values);
}
