import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const windows = process.platform === "win32";
const selection = process.argv[2];
const withLocalDatabase = selection === "api-db";
assert.ok(
  [undefined, "api", "api-db", "web"].includes(selection),
  "Expected api, api-db, or web",
);

if (withLocalDatabase) {
  assert.ok(
    process.env.CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE,
    "Set CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE for api-db",
  );
}

function getPort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

async function verifyWorker(directory, command, args, routes) {
  const port = await getPort();
  const child = spawn(
    command,
    [...args, "--ip", "127.0.0.1", "--port", String(port)],
    {
      cwd: join(root, directory),
      detached: !windows,
      env: {
        ...process.env,
        WRANGLER_SEND_METRICS: "false",
        WRANGLER_HIDE_BANNER: "true",
      },
      stdio: "inherit",
    },
  );
  let startupError;
  child.on("error", (error) => {
    startupError = error;
  });

  try {
    const deadline = Date.now() + 120_000;
    for (const [path, status, body] of routes) {
      const url = `http://127.0.0.1:${port}${path}`;
      let response;
      while (!response && Date.now() < deadline) {
        if (startupError) throw startupError;
        assert.equal(
          child.exitCode,
          null,
          `${directory} exited during startup`,
        );
        assert.equal(
          child.signalCode,
          null,
          `${directory} received a signal during startup`,
        );
        response = await fetch(url, {
          signal: AbortSignal.timeout(15_000),
        }).catch(() => undefined);
        if (!response) await delay(300);
      }

      assert.ok(response, `Timed out waiting for ${directory}${path}`);
      assert.equal(response.status, status, `${directory}${path}`);
      assert.match(response.headers.get("cache-control") ?? "", /\bno-store\b/);
      assert.deepEqual(await response.json(), body);
      console.log(`${directory}${path} → ${status}`);
    }
  } finally {
    if (child.pid && child.exitCode === null && child.signalCode === null) {
      if (windows) {
        spawnSync("taskkill.exe", ["/pid", String(child.pid), "/t", "/f"], {
          stdio: "ignore",
        });
      } else {
        process.kill(-child.pid, "SIGTERM");
      }
    }
  }
}

if (selection !== "web") {
  await verifyWorker(
    "apps/api",
    "uv",
    [
      "run",
      "--locked",
      "pywrangler",
      "dev",
      "-c",
      "wrangler.toml",
      "-c",
      "core.toml",
      "--local",
      "--show-interactive-dev-session",
      "false",
      ...(withLocalDatabase ? ["--env", "local-db"] : []),
    ],
    [
      ["/health", 200, { status: "ok" }],
      ["/health/live", 200, { status: "ok" }],
      withLocalDatabase
        ? ["/health/ready", 200, { status: "ok" }]
        : ["/health/ready", 503, { status: "unavailable" }],
    ],
  );
}

if (selection === undefined || selection === "web") {
  await verifyWorker(
    "apps/web",
    process.execPath,
    [
      join(root, "node_modules", "wrangler", "bin", "wrangler.js"),
      "dev",
      "--local",
      "--show-interactive-dev-session",
      "false",
    ],
    [["/health", 200, { status: "ok" }]],
  );
}
