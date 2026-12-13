"use client";
import { useActionState, type ReactNode } from "react";
import { sponsorAction } from "./actions";
export function SponsorForm({
  action,
  id = "",
  children,
}: {
  action: string;
  id?: string;
  children: ReactNode;
}) {
  const [error, submit, busy] = useActionState(sponsorAction, "");
  return (
    <form action={submit} className="grid gap-3 text-sm">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      <fieldset
        disabled={busy}
        className="grid min-w-0 gap-4 disabled:opacity-50"
      >
        {children}
      </fieldset>
      {busy && <p role="status">Saving…</p>}
      {error && (
        <p role="alert" className="text-red-800">
          {error}
        </p>
      )}
    </form>
  );
}
