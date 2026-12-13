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
for (let i = 0; i < 21; i++) {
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
      if (i) samples[index].push(Math.round(performance.now() - start));
      if (index === 0) assert.equal(data.status, "ok");
      if (index === 1) assert(Array.isArray(data.items));
      if (index === 2)
        assert.deepEqual(
          data.map(({ plan, cents, currency }) => [plan, cents, currency]),
          [
            ["Silver", 1900, "USD"],
            ["Gold", 4900, "USD"],
            ["Diamond", 9900, "USD"],
          ],
        );
      if (index === 3) assert(Array.isArray(data) && data.length <= 3);
    }),
  );
}
for (const [i, series] of samples.entries()) {
  series.sort((a, b) => a - b);
  console.log(paths[i], {
    n: series.length,
    p50: series[9],
    p95: series[18],
    max: series[19],
  });
  if (series[18] >= 500) process.exitCode = 1;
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
