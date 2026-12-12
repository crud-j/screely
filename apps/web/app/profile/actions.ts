"use server";

import { redirect } from "next/navigation";
import { exchangeTokens, revokeSession } from "../_identity/provider";
import { clearSession, readSession } from "../_identity/session";

export async function signOut() {
  const { accessToken, refreshToken } = await readSession();
  await clearSession();

  let revoked = accessToken ? await revokeSession(accessToken) : false;
  if (!revoked && refreshToken) {
    const session = await exchangeTokens("refresh_token", {
      refresh_token: refreshToken,
    });
    if (session.status === "ok") {
      revoked = await revokeSession(session.data.access_token);
    }
  }
  if (!revoked && (accessToken || refreshToken)) {
    console.warn("Supabase session revocation could not be confirmed");
  }
  redirect("/sign-in");
}
