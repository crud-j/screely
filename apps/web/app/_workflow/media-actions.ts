"use server";
import { redirect } from "next/navigation";
import { readSession } from "../_identity/session";
import { fetchApi } from "../_server/api";
import { requestWorkflow } from "./service";
export async function mediaAction(form: FormData) {
  const value = (k: string) => String(form.get(k) ?? "").trim();
  const action = value("action"),
    app = value("app"),
    id = value("image");
  const admin = ["approve", "reject", "publish", "term"].includes(action);
  const back = admin
    ? "/admin/publication?"
    : "/dashboard/developer/screenshots?app=" + encodeURIComponent(app) + "&";
  let response;
  if (action === "publish")
    response = await requestWorkflow("publication", { slug: app });
  else if (action === "term")
    response = await requestWorkflow("terms", {
      name: value("name"),
      slug: value("slug"),
      kind: value("kind"),
    });
  else if (action === "upload" && /^[a-z0-9-]+$/.test(app)) {
    const { accessToken } = await readSession();
    if (!accessToken) redirect("/profile");
    const file = form.get("png");
    if (
      !(file instanceof File) ||
      file.type !== "image/png" ||
      file.size > 2097152
    )
      redirect(back + "error=png");
    const query = new URLSearchParams();
    for (const k of ["alt", "source", "platform", "description", "device"])
      query.set(k, value(k));
    response = await fetchApi(
      "/api/v1/media/upload/" + app + "?" + query,
      { Authorization: "Bearer " + accessToken, "Content-Type": "image/png" },
      await file.arrayBuffer(),
    ).catch(() => null);
  } else if (
    /^[0-9a-f-]{36}$/.test(id) &&
    [
      "primary",
      "order",
      "show",
      "hide",
      "remove",
      "approve",
      "reject",
    ].includes(action)
  ) {
    response = await requestWorkflow(
      "media/" +
        id +
        "/" +
        action +
        (action === "order" ? "?position=" + Number(value("position")) : ""),
      {},
    );
  }
  redirect(
    back +
      (response?.ok
        ? "done=" + action
        : action === "upload" && [413, 415, 422].includes(response?.status ?? 0)
          ? "error=png"
          : "error=change"),
  );
}
