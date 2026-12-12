"use server";

type Profile = { id: string; display_name: string | null };

export type SignInState = { profile?: Profile; error?: string };

const serviceError = {
  error: "Sign-in is temporarily unavailable. Try again shortly.",
};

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

  const supabaseUrl = process.env.SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  const apiUrl = process.env.SCREELY_API_URL;
  if (!supabaseUrl || !publishableKey || !apiUrl) return serviceError;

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
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!auth.ok) {
      return [400, 401, 403].includes(auth.status)
        ? { error: "The email or password is incorrect." }
        : serviceError;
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

    const response = await fetch(new URL("/api/v1/users/me", apiUrl), {
      headers: { Authorization: "Bearer " + credentials.access_token },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return serviceError;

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
  } catch {
    return serviceError;
  }
}
