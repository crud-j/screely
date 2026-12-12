"use server";
import { redirect } from "next/navigation";
import { requestWorkflow } from "./service";

export async function save(
  kind: "profile" | "submit" | "review",
  _state: string,
  form: FormData,
) {
  const value = (key: string) => String(form.get(key) ?? "").trim();
  const slug = value("slug"),
    name = value("name"),
    id = value("attempt");
  let response;
  if (kind === "profile") {
    response = await requestWorkflow("developers/me/profile", {
      slug,
      name,
      bio: value("bio"),
    });
  } else if (kind === "submit") {
    response = await requestWorkflow("submissions", {
      slug,
      name,
      category: form.getAll("category"),
      tag: form.getAll("tag"),
      platform: form.getAll("platform"),
      summary: value("summary"),
      description: value("description"),
      ...(id ? { previous: id } : {}),
    });
  } else if (kind === "review" && /^[0-9a-f-]{36}$/.test(id)) {
    response = await requestWorkflow("submissions/" + id + "/review", {
      decision: value("decision"),
      reason: value("reason"),
    });
  } else return "Invalid action.";
  if (response?.ok)
    redirect(
      kind === "review" ? "/admin/submissions" : "/dashboard/developer/apps",
    );
  switch (response?.status) {
    case 409:
      return "This slug is taken or the submission has changed. Check the latest submissions.";
    case 403:
      return "You don’t have permission to make this change.";
    case 404:
      return "This submission is no longer available.";
    case 422:
      return kind === "review"
        ? "Provide a reason for rejection."
        : "Check the slug and fill in all required fields.";
    default:
      return "Couldn’t confirm this change. Refresh to check its status before retrying.";
  }
}
