import { Client } from "pg";
import { createHmac, randomInt, randomUUID } from "node:crypto";

// The API's finite set of public reads. All SQL is fixed before any request.
const ready = "/health/ready";
const apps = "/api/v1/apps";
const prices = "/api/v1/pricing-plans";
const sponsored = "/api/v1/sponsored-apps";
const queries = new Map([
  [ready, "SELECT 1 AS ready"],
  [
    apps,
    "SELECT slug,name,summary,categories,tags,platforms,cover FROM discovery.catalog ORDER BY lower(name),slug LIMIT 21",
  ],
  [
    prices,
    "SELECT plan,cents,currency,weight FROM sponsorship.pricing_plans ORDER BY cents",
  ],
]);
const cards = new Map(
  ["local-db", "staging", "ci"].map((env) => [
    env,
    `SELECT name,slug,image,alt,headline,weight,placement,version FROM sponsorship.active_cards WHERE environment='${env}' LIMIT 9`,
  ]),
);

export function publicPath(request) {
  if (request.method !== "GET") return null;
  const { pathname, searchParams } = new URL(request.url);
  if (pathname === apps) {
    const defaults = new Map([
      ["page", "1"],
      ["sort", "name"],
      ["q", ""],
      ["category", ""],
      ["tag", ""],
      ["platform", ""],
    ]);
    for (const [key, value] of searchParams)
      if (key !== "_retry" && defaults.get(key) !== value) return null;
  }
  return queries.has(pathname) || pathname === sponsored ? pathname : null;
}

async function query(binding, sql, ctx) {
  // One implicit transaction, one restricted role, no cross-request sockets.
  const client = new Client({
    connectionString: binding.connectionString,
    connectionTimeoutMillis: 5000,
  });
  try {
    await client.connect();
    const [, result] = await client.query(
      "SET LOCAL ROLE screely_catalog_reader; " + sql,
    );
    return result.rows;
  } finally {
    ctx.waitUntil(client.end());
  }
}

function mac(key, text) {
  return createHmac("sha256", key).update(text).digest("hex");
}

// Same display format and weighted sampling without replacement as rotation.py.
export function draw(pool, key, environment, ticket = randomInt) {
  const result = [];
  while (pool.length && result.length < 3) {
    let offset = ticket(pool.reduce((n, c) => n + c.weight, 0));
    const card = pool.find((c) => (offset -= c.weight) < 0);
    const { name, slug, image, alt, headline } = card;
    const data = JSON.stringify({
      did: randomUUID(),
      pid: card.placement,
      vid: card.version,
      pos: result.length + 1,
      exp: Math.floor(Date.now() / 1000) + 600,
      env: environment,
    });
    const reference =
      Buffer.from(data).toString("hex") + "." + mac(key, "display:" + data);
    result.push({ name, slug, image, alt, headline, reference });
    pool = pool.filter((c) => c.slug !== slug);
  }
  return result;
}

export async function read(path, request, env, ctx, execute = query) {
  const privateRead = path === sponsored;
  const headers = {
    "Cache-Control": privateRead ? "private, no-store" : "no-store",
  };
  const reply = (body, status = 200) =>
    Response.json(body, { status, headers });
  const { SCREELY_ENV: environment, SIMULATOR_KEY: key } = env;
  let sql = queries.get(path);
  if (privateRead) {
    sql = cards.get(environment);
    if (!sql || !key || key.length < 32)
      return reply({ detail: "Simulator disabled." }, 404);
    const ip = request.headers.get("cf-connecting-ip") ?? "local";
    const name = "GET:" + mac(key, "catalog:" + ip);
    const limit = env.REQUEST_LIMITS;
    try {
      if (!(await limit.get(limit.idFromName(name)).admit(120))) {
        headers["Retry-After"] = "60";
        return reply({ detail: "Too many requests." }, 429);
      }
    } catch {
      headers["Retry-After"] = "60";
      return reply({ detail: "Request limit unavailable." }, 503);
    }
  }
  try {
    const rows = await execute(env.HYPERDRIVE, sql, ctx);
    if (path === ready) {
      if (rows.length === 1 && rows[0].ready === 1)
        return reply({ status: "ok" });
      return reply({ status: "unavailable" }, 503);
    }
    if (path === apps)
      return reply({
        items: rows.slice(0, 20),
        page: 1,
        has_more: rows.length > 20,
      });
    return reply(privateRead ? draw(rows, key, environment) : rows);
  } catch {
    return reply(
      path === ready
        ? { status: "unavailable" }
        : { detail: "Catalog unavailable." },
      503,
    );
  }
}
