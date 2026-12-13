"use server";

import { revalidatePath } from "next/cache";
import { requestWorkflow } from "../_workflow/service";

export type State = {
  error?: string;
  message?: string;
  proof?: { id: string; site: string; path: string; code: string };
};

export async function ownershipAction(
  _: State,
  form: FormData,
): Promise<State> {
  const val = (k: string) => String(form.get(k) ?? "").trim();
  const op = val("op"),
    slug = val("slug"),
    id = val("id");
  if (
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
    (op !== "start" && !/^[a-f0-9-]{36}$/.test(id))
  )
    return { error: "Invalid request." };
  let path: string,
    data: Record<string, unknown> = {},
    message: string;
  switch (op) {
    case "start":
      path = "apps/" + slug + "/ownership-checks";
      data = { store_url: val("store_url") };
      message = "Check created. Select a verification method below.";
      break;
    case "verify":
      path = "ownership-checks/" + id + "/verify";
      message = "Website checked.";
      break;
    case "evidence":
      path = "ownership-checks/" + id + "/evidence";
      data = { method: val("method"), reference: val("reference") };
      message = "Evidence saved.";
      break;
    case "claim":
      path = "apps/" + slug + "/claims";
      data = { check_id: id };
      message = "Claim sent for independent review.";
      break;
    case "review":
      path =
        (val("claim") === "true" ? "claims/" : "ownership-checks/") +
        id +
        "/review";
      data = {
        decision: val("decision"),
        reason: val("reason"),
        confirmed: form.has("confirmed"),
      };
      message = "Review recorded.";
      break;
    default:
      return { error: "Unknown action." };
  }
  const response = await requestWorkflow(path, data);
  if (!response?.ok)
    return {
      error:
        response?.status === 409
          ? "This check has changed or is unavailable. Refresh and check your existing requests."
          : response?.status === 422
            ? ((
                {
                  start:
                    "Use an App Store or Google Play URL, or leave the URL blank.",
                  verify:
                    "Check the file path and exact code, or provide other evidence.",
                  review:
                    "Add feedback and confirm independent verification before approving.",
                } as Record<string, string>
              )[op] ?? "Check the required fields.")
            : response?.status === 403
              ? "Create a developer profile first or check your permissions."
              : "Couldn’t confirm the change. Refresh to check its status.",
    };
  const result = await response.json();
  revalidatePath("/dashboard/developer/claims");
  revalidatePath("/admin/claims");
  revalidatePath("/dashboard/developer/apps");
  revalidatePath("/apps/" + slug);
  if (result.code)
    return {
      proof: {
        id: result.id,
        site: result.site,
        path: result.path,
        code: result.code,
      },
    };
  return { message };
}
