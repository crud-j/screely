"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";

type IdentityBindings = {
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  SCREELY_API?: { fetch(request: Request): Promise<Response> };
};

type Profile = { id: string; display_name: string | null };

export type SignInState = { profile?: Profile; error?: string };

const serviceError = {
  error: "Sign-in is temporarily unavailable. Try again shortly.",
};

function identityBindings(): IdentityBindings {
  try {
    return getCloudflareContext().env as IdentityBindings;
  } catch {
    // Plain Next.js runs without a Worker context.
    return {};
  }
}

export async function signIn(
  _previousState: SignInState,
  form: FormData,
): Promise<SignInState> {
  const email = form.get("email");
  const password = form.get("password");
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    email.length > 254 ||
    !password ||
    password.length > 1024
  ) {
    return { error: "Enter your email and password." };
  }

  const bindings = identityBindings();
  const supabaseUrl = bindings.SUPABASE_URL ?? process.env.SUPABASE_URL;
  const publishableKey =
    bindings.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY;
  const api = bindings.SCREELY_API;
  const apiUrl = api
    ? "https://screely-api.internal"
    : process.env.SCREELY_API_URL;
  if (!supabaseUrl || !publishableKey || !apiUrl) {
    console.warn("Identity bindings are incomplete");
    return serviceError;
  }

  let dependency = "Supabase Auth";
  try {
    const signInUrl = new URL(
      "/auth/v1/token?grant_type=password",
      supabaseUrl,
    );
    const auth = await fetch(signInUrl, {
      method: "POST",
      headers: {
        apikey: publishableKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: email.trim(), password }),
      // Keep credentialed requests on the configured origin.
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!auth.ok) {
      if ([400, 401, 403].includes(auth.status)) {
        return { error: "The email or password is incorrect." };
      }
      console.warn("Supabase sign-in returned HTTP %d", auth.status);
      return serviceError;
    }

    const credentials: unknown = await auth.json();
    if (
      !credentials ||
      typeof credentials !== "object" ||
      !("access_token" in credentials) ||
      typeof credentials.access_token !== "string"
    ) {
      return serviceError;
    }

    dependency = "Screely API";
    const request = new Request(new URL("/api/v1/users/me", apiUrl), {
      headers: { Authorization: "Bearer " + credentials.access_token },
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const response = await (api ? api.fetch(request) : fetch(request));
    if (!response.ok) {
      console.warn("Screely profile request returned HTTP %d", response.status);
      return serviceError;
    }

    const profile: unknown = await response.json();
    if (
      !profile ||
      typeof profile !== "object" ||
      !("id" in profile) ||
      typeof profile.id !== "string"
    ) {
      return serviceError;
    }
    const displayName =
      "display_name" in profile && typeof profile.display_name === "string"
        ? profile.display_name
        : null;
    return { profile: { id: profile.id, display_name: displayName } };
  } catch (error) {
    console.warn(
      "%s request failed (%s)",
      dependency,
      error instanceof Error ? error.name : "unknown",
    );
    return serviceError;
  }
}
