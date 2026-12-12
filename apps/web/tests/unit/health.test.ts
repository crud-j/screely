import { describe, expect, it } from "vitest";
import { GET } from "../../app/health/route";

describe("web health", () => {
  it("returns uncached health status", async () => {
    const response = GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });
});
