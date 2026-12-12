"use server";

import { redirect } from "next/navigation";
import { exchangeTokens } from "../_identity/provider";
import { writeSession } from "../_identity/session";

export type SignInState = { error?: string };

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

  const session = await exchangeTokens("password", {
    email: email.trim(),
    password,
  });
  if (session.status === "invalid") {
    return { error: "The email or password is incorrect." };
  }
  if (session.status !== "ok") {
    return { error: "Sign-in is temporarily unavailable. Try again shortly." };
  }
  await writeSession(session.data);
  redirect("/profile");
}
