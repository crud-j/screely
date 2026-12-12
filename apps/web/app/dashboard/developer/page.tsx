import { WorkflowForm } from "../../_workflow/form";
import { Shell } from "../../_workflow/shell";
import { loadWorkflow, type Developer } from "../../_workflow/service";

export default async function DeveloperPage() {
  const profile = await loadWorkflow<Developer | null>("developers/me/profile");
  return (
    <Shell title="Developer profile">
      {profile.ok ? (
        <>
          <p>
            Your name and bio become public when your first app is published.
          </p>
          <WorkflowForm kind="profile" item={profile.data} />
        </>
      ) : (
        <p role="alert">{profile.error}</p>
      )}
    </Shell>
  );
}
