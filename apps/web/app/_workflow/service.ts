import "server-only";
import { redirect } from "next/navigation";
import { readSession } from "../_identity/session";
import { fetchApi } from "../_server/api";

export type Developer = { slug: string; name: string; bio: string };
export type Attempt = {
  id: string;
  slug: string;
  developer: string;
  name: string;
  summary: string;
  description: string;
  status: string;
  reason: string | null;
  latest: boolean;
  category: string[];
  tag: string[];
  platform: string[];
};

export async function requestWorkflow(
  path: string,
  data?: Record<string, unknown>,
) {
  const { accessToken, refreshToken } = await readSession();
  if (!accessToken) redirect(refreshToken ? "/profile/renew" : "/sign-in");
  const response = await fetchApi(
    "/api/v1/" + path,
    {
      Authorization: "Bearer " + accessToken,
      "Content-Type": "application/json",
    },
    data ? JSON.stringify(data) : undefined,
  ).catch(() => null);
  if (response?.status === 401) redirect("/sign-in");
  return response;
}

export async function loadWorkflow<T>(
  path: string,
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const response = await requestWorkflow(path);
  if (response?.ok) {
    try {
      return { ok: true, data: (await response.json()) as T };
    } catch {}
  }
  return {
    ok: false,
    error:
      response?.status === 403
        ? "Your account doesn’t have the required role for this page."
        : "This page is temporarily unavailable. Please try again.",
  };
}
