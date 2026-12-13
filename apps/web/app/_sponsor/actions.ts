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
    case "read":
      if (!id) return "Choose a notice.";
      path = "notifications/" + id + "/read";
      body = {};
      dest = "/dashboard/notifications";
      break;
    case "polar":
    case "checkout":
    case "cancel":
      if (!id || !uuid.test(v("placement"))) return "Invalid placement.";
      path = "placements/" + v("placement") + "/" + action;
      body = action !== "cancel" ? { key: v("key") } : {};
      dest = "/dashboard/subscriptions";
      break;
    case "change-plan":
    case "cancel-renewal":
      if (!id) return "Choose a campaign.";
      path = "subscriptions/" + id + "/" + action;
      body = action === "change-plan" ? { plan: v("plan") } : {};
      dest = "/dashboard/subscriptions";
      break;
    case "outcome":
    case "refund":
    case "reconcile":
      if (action !== "reconcile" && !id) return "Choose a payment.";
      path =
        action === "outcome"
          ? "test/payments/" + id + "/outcome"
          : "admin/payments/" +
            (action === "refund" ? id + "/refund" : "reconcile");
      body =
        action === "outcome"
          ? { key: v("key"), result: v("result"), delay: form.has("delay") }
          : action === "refund"
            ? { reason: v("reason") }
            : {};
      dest = "/admin/payments";
      break;
    case "reserve":
    case "renew":
    case "leave": {
      const pid = v("placement");
      if (!id || (action !== "reserve" && !uuid.test(pid)))
        return "Check booking.";
      path =
        action === "reserve"
          ? "sponsorships/" + id + "/reservations"
          : action === "renew"
            ? "placements/" + pid + "/renew"
            : "waitlist/" + pid + "/leave";
      body =
        action === "leave"
          ? {}
          : { key: v("key"), wait_if_full: form.has("wait") };
      if (action === "reserve") body.starts = v("starts");
      dest += "/" + id;
      break;
    }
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
    if (detail?.detail === "APP_BOOKING_OVERLAP")
      return "This app already has a booking on those dates. Choose a later start.";
    if (["FULL", "PRIORITY"].includes(detail?.detail))
      return "No places available. Join the waitlist or choose later dates.";
    if (detail?.detail === "INVALID_DATE")
      return "Select a future date and time.";
    return typeof detail?.detail === "string"
      ? detail.detail
      : "Check the details and try again.";
  }
  if (action === "card") dest += "/" + (await response.json()).id;
  if (action === "polar") {
    const { url } = await response.json();
    if (typeof url !== "string" || !url.startsWith("https://sandbox.polar.sh/"))
      return "The test checkout link was invalid.";
    redirect(url);
  }
  redirect(dest);
}
