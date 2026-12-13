import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";
import { draw, publicPath, read } from "../edge/reads.mjs";

const request = (path, method = "GET") =>
  new Request("https://api.test" + path, { method });
const path = "/api/v1/sponsored-apps";
const key = randomUUID();
const sandbox = { SCREELY_ENV: "staging", SIMULATOR_KEY: key };

test("legacy payment credentials never reach jobs or checkout", async () => {
  const hooks = registerHooks({
    resolve(name, context, next) {
      return name === "cloudflare:workers"
        ? {
            shortCircuit: true,
            url: "data:text/javascript,export class DurableObject {}",
          }
        : next(name, context);
    },
  });
  try {
    const { default: worker } = await import("../edge/worker.mjs");
    const env = {
      ...sandbox,
      SIMULATED_CHECKOUT_ENABLED: "false",
      POLAR_SANDBOX_TOKEN: "unused",
      POLAR_GOLD_PRODUCT: "unused",
      POLAR_SANDBOX_WEBHOOK_SECRET: "historical",
      CORE: { serve: (_, config) => JSON.parse(config), run_jobs: JSON.parse },
    };
    const action = request("/api/v1/placements/test/checkout", "POST");
    action.headers.set("SIMULATED_CHECKOUT_ENABLED", "true");
    assert.deepEqual(worker.fetch(action, env), {
      ...sandbox,
      SIMULATED_CHECKOUT_ENABLED: "false",
    });
    assert.deepEqual(worker.scheduled({}, env), sandbox);
    assert.deepEqual(
      worker.fetch(request("/api/v1/webhooks/payments/polar", "POST"), env),
      {
        ...sandbox,
        POLAR_SANDBOX_WEBHOOK_SECRET: "historical",
      },
    );
  } finally {
    hooks.deregister();
  }
});

test("pausing checkout leaves signed displays available", async () => {
  const env = {
    ...sandbox,
    SIMULATED_CHECKOUT_ENABLED: "false",
    REQUEST_LIMITS: {
      idFromName: String,
      get: () => ({ admit: async () => true }),
    },
  };
  const r = await read(path, request(path), env, null, async () => [
    {
      slug: "sample",
      weight: 1,
      placement: randomUUID(),
      version: randomUUID(),
    },
  ]);
  assert.equal(r.status, 200);
  const [{ reference }] = await r.json();
  const [raw, mac] = reference.split(".");
  assert.equal(
    mac,
    createHmac("sha256", key)
      .update("display:" + Buffer.from(raw, "hex"))
      .digest("hex"),
  );
});

test("only known, unfiltered GETs use the public reader", () => {
  for (const url of [
    "/api/v1/apps",
    "/api/v1/apps?page=1&q=&sort=name",
    path,
    "/health/ready",
    "/api/v1/pricing-plans",
  ]) {
    assert.equal(publicPath(request(url)), url.split("?")[0]);
    assert.equal(publicPath(request(url, "POST")), null);
  }
  for (const url of [
    "/api/v1/apps?sort=popular",
    "/api/v1/apps?category=game",
    "/api/v1/apps?tag=x&tag=",
    "/api/v1/apps?page=0",
    "/api/v1/apps?page=2",
    "/api/v1/apps/one",
    path + "/events",
    "/api/v1/users/me",
  ])
    assert.equal(publicPath(request(url)), null);
});

test("readiness fails closed and the catalog holds back the extra row", async () => {
  for (const execute of [
    async () => [],
    async () => {
      throw new Error("unavailable");
    },
  ]) {
    const r = await read(
      "/health/ready",
      request("/health/ready"),
      {},
      null,
      execute,
    );
    assert.equal(r.status, 503);
    assert.deepEqual(await r.json(), { status: "unavailable" });
  }
  const row = { slug: "sample" };
  const r = await read(
    "/api/v1/apps",
    request("/api/v1/apps"),
    {},
    null,
    async () => Array(21).fill(row),
  );
  assert.deepEqual(await r.json(), {
    items: Array(20).fill(row),
    page: 1,
    has_more: true,
  });
  assert.equal(r.headers.get("Cache-Control"), "no-store");
});

test("sponsorship admission fails closed before querying", async () => {
  const denied = {
    idFromName: (name) => {
      assert.match(name, /^GET:[a-f0-9]{64}$/);
      return name;
    },
    get: () => ({
      admit: async (n) => {
        assert.equal(n, 120);
        return false;
      },
    }),
  };
  let queries = 0;
  for (const [env, status] of [
    [{}, 404],
    [{ ...sandbox, SCREELY_ENV: "production" }, 404],
    [sandbox, 503],
    [{ ...sandbox, REQUEST_LIMITS: denied }, 429],
  ]) {
    const r = await read(path, request(path), env, null, async () => {
      queries++;
      return [];
    });
    assert.equal(r.status, status);
    if (status !== 404) assert.equal(r.headers.get("Retry-After"), "60");
  }
  assert.equal(queries, 0);
});

test("draw uses weights without repeated slugs and signs the private event fields", () => {
  const pool = ["one", "two", "three", "three", "four"].map((slug, i) => ({
    slug,
    placement: randomUUID(),
    version: randomUUID(),
    weight: [1, 2, 4, 4, 1][i],
    internal: "private",
  }));
  const chosen = draw(pool, key, "staging", (n) => (n > 3 ? 3 : 0));
  assert.deepEqual(
    chosen.map((x) => x.slug),
    ["three", "four", "one"],
  );
  for (const [index, card] of chosen.entries()) {
    assert.equal(card.internal, undefined);
    assert.equal(card.placement, undefined);
    const [raw, mac] = card.reference.split(".");
    const data = Buffer.from(raw, "hex").toString();
    assert.equal(
      mac,
      createHmac("sha256", key)
        .update("display:" + data)
        .digest("hex"),
    );
    const { pos, env, pid, vid, exp } = JSON.parse(data);
    const source = pool.find((x) => x.slug === card.slug);
    assert.deepEqual(
      [pos, env, pid, vid],
      [index + 1, "staging", source.placement, source.version],
    );
    assert.ok(exp > Date.now() / 1000);
  }
});
