import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";

type IdentityBindings = {
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  SCREELY_API?: { fetch(request: Request): Promise<Response> };
};

export type Tokens = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
};

type Profile = { id: string; display_name: string | null };
type IdentityResult<T> =
  { status: "ok"; data: T } | { status: "invalid" } | { status: "unavailable" };

function identityBindings(): IdentityBindings {
  try {
    return getCloudflareContext().env as IdentityBindings;
  } catch {
    // Plain Next.js runs without a Worker context.
    return {};
  }
}

function authRequest(
  path: string,
  options: { body: Record<string, string> } | { accessToken: string },
) {
  const bindings = identityBindings();
  const url = bindings.SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key =
    bindings.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase bindings are incomplete");

  const headers = new Headers({ apikey: key });
  let body: string | undefined;
  if ("body" in options) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  } else {
    headers.set("Authorization", "Bearer " + options.accessToken);
  }
  return fetch(new URL(path, url), {
    method: "POST",
    headers,
    body,
    // Credentialed requests stay on the configured origin.
    redirect: "manual",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
}

export async function exchangeTokens(
  grantType: "password" | "refresh_token",
  body: Record<string, string>,
): Promise<IdentityResult<Tokens>> {
  try {
    const auth = await authRequest("/auth/v1/token?grant_type=" + grantType, {
      body,
    });
    if ([400, 401, 403].includes(auth.status)) return { status: "invalid" };
    if (!auth.ok) return { status: "unavailable" };

    const tokens: Partial<Tokens> | null = await auth.json();
    if (
      !tokens ||
      typeof tokens.access_token !== "string" ||
      !tokens.access_token ||
      typeof tokens.refresh_token !== "string" ||
      !tokens.refresh_token ||
      typeof tokens.expires_in !== "number" ||
      !Number.isSafeInteger(tokens.expires_in) ||
      tokens.expires_in < 1
    ) {
      return { status: "unavailable" };
    }
    return {
      status: "ok",
      data: {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expires_in: tokens.expires_in,
      },
    };
  } catch {
    return { status: "unavailable" };
  }
}

export async function revokeSession(accessToken: string) {
  try {
    const response = await authRequest("/auth/v1/logout?scope=local", {
      accessToken,
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function getProfile(
  accessToken: string,
): Promise<IdentityResult<Profile>> {
  const api = identityBindings().SCREELY_API;
  const apiUrl = api
    ? "https://screely-api.internal"
    : process.env.SCREELY_API_URL;
  if (!apiUrl) return { status: "unavailable" };

  try {
    const request = new Request(new URL("/api/v1/users/me", apiUrl), {
      headers: { Authorization: "Bearer " + accessToken },
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const response = await (api ? api.fetch(request) : fetch(request));
    if (response.status === 401) return { status: "invalid" };
    if (!response.ok) return { status: "unavailable" };

    const profile: Partial<Profile> | null = await response.json();
    if (!profile || typeof profile.id !== "string") {
      return { status: "unavailable" };
    }
    return {
      status: "ok",
      data: {
        id: profile.id,
        display_name:
          typeof profile.display_name === "string"
            ? profile.display_name
            : null,
      },
    };
  } catch {
    return { status: "unavailable" };
  }
}
