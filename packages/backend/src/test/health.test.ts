import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "../app";
import { MemorySnapshotStore } from "../storage/memory";

let app: FastifyInstance | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe("GET /health", () => {
  it("reports a healthy service", async () => {
    app = await buildApp({ store: new MemorySnapshotStore(), logger: false });

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: "ok" });
    expect(response.json().timestamp).toEqual(expect.any(String));
  });

  it("returns a structured 404 for unknown routes", async () => {
    app = await buildApp({ store: new MemorySnapshotStore(), logger: false });

    const response = await app.inject({ method: "GET", url: "/does-not-exist" });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ error: "NotFound" });
  });
});
