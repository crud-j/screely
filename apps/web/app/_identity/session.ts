import "server-only";

import { cookies } from "next/headers";
import type { Tokens } from "./provider";

const accessCookie = "__Host-screely-access";
const refreshCookie = "__Host-screely-refresh";
const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;

export async function readSession() {
  const store = await cookies();
  return {
    accessToken: store.get(accessCookie)?.value,
    refreshToken: store.get(refreshCookie)?.value,
  };
}

export async function writeSession(tokens: Tokens) {
  const store = await cookies();
  store.set(accessCookie, tokens.access_token, {
    ...cookieOptions,
    maxAge: Math.max(1, tokens.expires_in - 30),
  });
  store.set(refreshCookie, tokens.refresh_token, {
    ...cookieOptions,
    maxAge: 30 * 24 * 60 * 60,
  });
}

export async function clearSession() {
  const store = await cookies();
  store.set(accessCookie, "", { ...cookieOptions, maxAge: 0 });
  store.set(refreshCookie, "", { ...cookieOptions, maxAge: 0 });
}
