"use client";
import { useActionState } from "react";
import { save } from "./actions";
import type { Developer, Attempt } from "./service";

import type { Term } from "../apps/catalog";
type Props =
  | { kind: "profile"; item?: Developer | null }
  | { kind: "submit"; terms: Term[]; item?: Attempt }
  | { kind: "review"; item: Attempt };
const field =
  "mt-1 block w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base font-normal";
const button =
  "rounded-md bg-slate-900 px-5 py-2.5 font-medium text-white disabled:opacity-60";

export function WorkflowForm(props: Props) {
  const [error, action, pending] = useActionState(
    save.bind(null, props.kind),
    "",
  );
  const { item, kind } = props;
  return (
    <form
      onReset={(event) => event.preventDefault()}
      action={action}
      className="grid gap-5 text-sm font-medium"
    >
      {kind !== "profile" && item && (
        <input type="hidden" name="attempt" value={item.id} />
      )}
      {kind === "review" ? (
        <>
          <label>
            Feedback (required to reject)
            <textarea
              name="reason"
              className={field}
              rows={3}
              maxLength={600}
            />
          </label>
          <div className="flex gap-3">
            <button
              className={button}
              disabled={pending}
              name="decision"
              value="APPROVED"
            >
              Approve
            </button>
            <button
              className="rounded-md border px-5 py-2.5 text-red-800"
              disabled={pending}
              name="decision"
              value="REJECTED"
            >
              Reject
            </button>
          </div>
        </>
      ) : (
        <>
          <label>
            {kind === "profile" ? "Developer name" : "App name"}
            <input
              name="name"
              className={field}
              defaultValue={item?.name}
              maxLength={kind === "profile" ? 100 : 120}
              required
            />
          </label>
          <label>
            Slug
            <input
              name="slug"
              className={field + " read-only:bg-slate-100"}
              defaultValue={item?.slug}
              readOnly={!!item}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              maxLength={80}
              required
            />
            <span className="mt-1 block font-normal text-slate-600">
              Permanent URL name. Use lowercase letters, numbers and single
              hyphens.
            </span>
          </label>
          {kind === "profile" ? (
            <label>
              Bio
              <textarea
                className={field}
                name="bio"
                defaultValue={item?.bio}
                rows={4}
                maxLength={600}
                required
              />
            </label>
          ) : (
            <>
              {(["category", "tag", "platform"] as const).map((key) => (
                <fieldset key={key}>
                  <legend className="mb-2 capitalize">{key}</legend>
                  <div className="flex flex-wrap gap-3">
                    {props.terms
                      .filter((t) => t.kind === key)
                      .map((t) => (
                        <label
                          key={t.slug}
                          className="flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2"
                        >
                          <input
                            type="checkbox"
                            name={key}
                            value={t.slug}
                            defaultChecked={item?.[key].includes(t.slug)}
                          />
                          {t.name}
                        </label>
                      ))}
                  </div>
                </fieldset>
              ))}
              <label>
                Summary
                <textarea
                  className={field}
                  name="summary"
                  defaultValue={item?.summary}
                  rows={2}
                  maxLength={280}
                  required
                />
              </label>
              <label>
                Description
                <textarea
                  className={field}
                  name="description"
                  defaultValue={item?.description}
                  rows={6}
                  maxLength={10000}
                  required
                />
              </label>
            </>
          )}
          <button className={button} disabled={pending}>
            {kind === "profile"
              ? "Save profile"
              : item
                ? "Resubmit for review"
                : "Submit for review"}
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="text-red-800">
          {error}
        </p>
      )}
    </form>
  );
}
