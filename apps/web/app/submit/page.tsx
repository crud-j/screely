import { getTerms } from "../apps/catalog";
import Link from "next/link";
import { WorkflowForm } from "../_workflow/form";
import { Shell } from "../_workflow/shell";
import { loadWorkflow, type Developer } from "../_workflow/service";

export default async function SubmitPage() {
  const terms = await getTerms();
  const profile = await loadWorkflow<Developer | null>("developers/me/profile");
  return (
    <Shell title="Submit an app">
      {!profile.ok ? (
        <p role="alert">{profile.error}</p>
      ) : profile.data ? (
        <>
          <p>
            Submitting as <strong>{profile.data.name}</strong>. A moderator will
            review your app before publication.
          </p>
          {terms.status === "ok" ? (
            <WorkflowForm kind="submit" terms={terms.data} />
          ) : (
            <p>Classification unavailable.</p>
          )}
        </>
      ) : (
        <Link className="underline" href="/dashboard/developer">
          Create a developer profile first
        </Link>
      )}
    </Shell>
  );
}
