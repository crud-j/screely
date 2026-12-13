"use server";

import { redirect } from "next/navigation";
import { requestWorkflow } from "../_workflow/service";

const uuid = /^[a-f0-9-]{36}$/;
export async function sponsorAction(
  _prev: string,
  form: FormData,
): Promise<string> {
  const v = (k: string) => String(form.get(k) ?? "").trim();
  const id = v("id"),
    version = v("version"),
    action = v("action");
  let path: string,
    body: Record<string, unknown>,
    dest = "/dashboard/sponsorships";
  if (id && !uuid.test(id)) return "Check the campaign.";
  switch (action) {
    case "card":
      path = id ? "sponsorships/" + id + "/versions" : "sponsorships";
      body = {
        slug: v("slug"),
        plan: v("plan"),
        image: v("image"),
        headline: v("headline"),
      };
      break;
    case "review":
      if (!uuid.test(version) || !id) return "Choose a version.";
      path = "sponsorships/" + id + "/versions/" + version + "/review";
      body = { decision: v("decision"), reason: v("reason") };
      dest = "/admin/sponsorships";
      break;
    default:
      return "Unknown request.";
  }
  const response = await requestWorkflow(path, body);
  if (!response)
    return "Couldn’t confirm this action. Refresh before retrying.";
  if (!response.ok) {
    const detail = await response.json().catch(() => null);
    return typeof detail?.detail === "string"
      ? detail.detail
      : "Check the details and try again.";
  }
  if (action === "card") dest += "/" + (await response.json()).id;
  redirect(dest);
}
