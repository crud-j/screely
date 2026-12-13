// One ordinary mixed workload, with an explicit opt-in for the invalid-event burst.
import assert from "node:assert/strict";
const target = process.argv[2];
const origin = {
  local: "http://127.0.0.1:8787",
  staging: "https://screely-api-staging.screely-staging.workers.dev",
}[target];
assert(origin, "Choose local or staging");
const sponsored = "/api/v1/sponsored-apps";
const paths = [
  "/health/ready",
  "/api/v1/apps",
  "/api/v1/pricing-plans",
  sponsored,
];
const samples = paths.map(() => []);
const rounds = process.argv.includes("--extended") ? 60 : 20;
for (let i = 0; i < rounds; i++) {
  await Promise.all(
    paths.map(async (path, index) => {
      const start = performance.now();
      const response = await fetch(origin + path, { cache: "no-store" });
      assert.equal(
        response.status,
        200,
        path + " responded " + response.status,
      );
      const data = await response.json();
      samples[index].push(performance.now() - start);
      assert.match(response.headers.get("cache-control") ?? "", /no-store/);
      if (index === 0) assert.equal(data.status, "ok");
      if (index === 1) assert(Array.isArray(data.items));
      if (index === 2)
        assert.deepEqual(
          data.map(({ plan, cents, currency, weight }) => [
            plan,
            cents,
            currency,
            weight,
          ]),
          [
            ["Silver", 1900, "USD", 1],
            ["Gold", 4900, "USD", 2],
            ["Diamond", 9900, "USD", 4],
          ],
        );
      if (index === 3) assert(Array.isArray(data) && data.length <= 3);
    }),
  );
}
for (const [i, series] of samples.entries()) {
  const first = series[0];
  series.sort((a, b) => a - b);
  const p95 = series[Math.ceil(rounds * 0.95) - 1];
  console.log(paths[i], {
    n: series.length,
    first: Math.round(first),
    p50: Math.round(series[rounds / 2 - 1]),
    p95: Math.round(p95),
    max: Math.round(series.at(-1)),
  });
  if (p95 >= 500) process.exitCode = 1;
}
if (process.argv.includes("--burst")) {
  let refused = 0;
  for (let i = 0; i < 13; i++) {
    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        fetch(origin + sponsored + "/events", {
          method: "POST",
          body: JSON.stringify({ kind: "click", reference: "invalid" }),
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    for (const res of responses) {
      await res.arrayBuffer();
      if (res.status === 429) {
        assert(Number(res.headers.get("Retry-After")) > 0);
        refused++;
      } else assert.equal(res.status, 422);
    }
  }
  console.log({ refused, admitted: 130 - refused });
  assert.equal(refused, 10, "Run with a fresh 60-second event window");
  assert.equal((await fetch(origin + sponsored)).status, 200);
}
