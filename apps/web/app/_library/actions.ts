"use server";
import { redirect } from "next/navigation";
import { requestWorkflow } from "../_workflow/service";

export async function updateLibrary(form: FormData) {
  const value = (k: string) => String(form.get(k) ?? "").trim();
  const slug = value("slug"),
    id = value("collection"),
    action = value("action");
  const destination =
    value("from") === "app" && /^[a-z0-9-]+$/.test(slug)
      ? "/apps/" + slug
      : value("from") === "favorites"
        ? "/dashboard/favorites"
        : "/dashboard/collections";
  const base = "collections/" + id;
  const collection = {
    name: value("name"),
    description: value("description"),
    shared: form.has("shared"),
    curated: form.has("curated"),
  };
  let response;
  if (action === "favorite" || action === "unfavorite")
    response = await requestWorkflow("favorites", {
      slug,
      save: action === "favorite",
    });
  else if (action === "create")
    response = await requestWorkflow("collections", collection);
  else if (/^[a-f0-9-]{36}$/.test(id)) {
    if (action === "edit") response = await requestWorkflow(base, collection);
    else if (action === "delete")
      response = await requestWorkflow(base + "/delete", {});
    else if (action === "add" || action === "remove")
      response = await requestWorkflow(base + "/apps", {
        slug,
        save: action === "add",
        position: Number(value("position") || 1),
      });
  }
  redirect(destination + (response?.ok ? "?saved=1" : "?error=1"));
}
