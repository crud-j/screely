"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "./actions";

const initialState: SignInState = {};

export default function SignInForm() {
  const [state, action, pending] = useActionState(signIn, initialState);

  if (state.profile) {
    return (
      <section aria-live="polite">
        <h2 className="text-xl font-semibold">Your profile</h2>
        <dl className="mt-3 space-y-2 text-sm">
          {state.profile.display_name && (
            <div>
              <dt className="font-medium">Name</dt>
              <dd>{state.profile.display_name}</dd>
            </div>
          )}
          <div>
            <dt className="font-medium">Account ID</dt>
            <dd className="break-all text-slate-700">{state.profile.id}</dd>
          </div>
        </dl>
      </section>
    );
  }

  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1 text-sm font-medium">
        Email
        <input
          className="rounded-md border border-slate-400 px-3 py-2"
          name="email"
          type="email"
          autoComplete="username"
          maxLength={254}
          required
        />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Password
        <input
          className="rounded-md border border-slate-400 px-3 py-2"
          name="password"
          type="password"
          autoComplete="current-password"
          maxLength={1024}
          required
        />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-800">
          {state.error}
        </p>
      )}
      <button
        className="rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60"
        type="submit"
        disabled={pending}
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
