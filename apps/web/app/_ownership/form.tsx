"use client";
import { useActionState, type ReactNode } from "react";
import { ownershipAction } from "./actions";

export function OwnershipForm({
  op,
  slug,
  id,
  children,
}: {
  op: string;
  slug: string;
  id?: string;
  children: ReactNode;
}) {
  const [state, action, pending] = useActionState(ownershipAction, {});
  return (
    <form action={action} className="grid gap-3 text-sm">
      <input type="hidden" name="op" value={op} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="id" value={id ?? ""} />
      <fieldset
        className="grid min-w-0 gap-3 disabled:opacity-60"
        disabled={pending}
      >
        {children}
      </fieldset>
      {pending && <p role="status">Saving…</p>}
      {state.error && (
        <p role="alert" className="text-red-800">
          {state.error}
        </p>
      )}
      {state.message && <p role="status">{state.message}</p>}
      {state.proof && (
        <div role="status" className="grid gap-2 rounded-xl bg-teal-50 p-4">
          <p>
            Publish this code as plain text within one hour. It is shown only
            once.
          </p>
          <code className="break-all">
            {state.proof.site}
            {state.proof.path}
          </code>
          <code className="break-all font-bold">{state.proof.code}</code>
          <p>Then select Check website for this request.</p>
        </div>
      )}
    </form>
  );
}
