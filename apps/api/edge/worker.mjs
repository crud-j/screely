import { DurableObject } from "cloudflare:workers";
import { publicPath, read } from "./reads.mjs";

// Keep the deployed class name, table, epoch units and key scheme across upgrades.
export class RequestLimits extends DurableObject {
  expire(now) {
    const { sql } = this.ctx.storage;
    sql.exec("CREATE TABLE IF NOT EXISTS hits (at INTEGER NOT NULL)");
    sql.exec("DELETE FROM hits WHERE at <= ?", now - 60000);
  }
  async admit(ceiling) {
    const storage = this.ctx.storage;
    const now = Date.now();
    this.expire(now);
    if (storage.sql.exec("SELECT count(*) AS n FROM hits").one().n >= ceiling)
      return false;
    storage.sql.exec("INSERT INTO hits VALUES (?)", now);
    await storage.setAlarm(now + 60001);
    return true;
  }
  async alarm() {
    this.expire(Date.now());
  }
}

// Only explicit configuration travels over private Worker RPC. No HTTP headers
// or request fields can supply or override a binding.
function config(env, task) {
  const names = ["SCREELY_ENV", "SIMULATOR_KEY"];
  if (task === "request") {
    names.push(
      "SUPABASE_URL",
      "SUPABASE_PUBLISHABLE_KEY",
      "RESEND_WEBHOOK_SECRET",
      "SIMULATED_CHECKOUT_ENABLED",
    );
  } else if (task === "notice") names.push("RESEND_API_KEY");
  else if (task === "legacy-callback")
    names.push("POLAR_SANDBOX_WEBHOOK_SECRET");
  return JSON.stringify(
    Object.fromEntries(names.map((name) => [name, env[name]])),
  );
}

export default {
  fetch(request, env, ctx) {
    const path = publicPath(request);
    if (path) return read(path, request, env, ctx);
    const legacyCallback =
      request.method === "POST" &&
      new URL(request.url).pathname === "/api/v1/webhooks/payments/polar";
    return env.CORE.serve(
      request,
      config(env, legacyCallback ? "legacy-callback" : "request"),
    );
  },
  scheduled(controller, env) {
    return env.CORE.run_jobs(config(env, "schedule"));
  },
  async queue(batch, env) {
    for (const message of batch.messages) {
      try {
        await env.CORE.deliver(config(env, "notice"), String(message.body));
        message.ack();
      } catch {
        message.retry();
      }
    }
  },
};
