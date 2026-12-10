import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../app";
import { MemorySnapshotStore } from "../storage/memory";
import { mongoV1, postgresV1 } from "./fixtures";

let app: FastifyInstance;

beforeEach(async () => {
  app = await buildApp({ store: new MemorySnapshotStore(), logger: false });
});

afterEach(async () => {
  await app.close();
});

async function create(payload: object) {
  return app.inject({ method: "POST", url: "/api/schemas", payload });
}

describe("invalid input handling", () => {
  it("rejects a missing snapshot name with field-level issues", async () => {
    const { name: _ignored, ...withoutName } = postgresV1 as Record<string, unknown>;

    const response = await create(withoutName);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ error: "ValidationError" });
    expect(response.json().issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: "name" })]),
    );
  });

  it("rejects an unsupported dialect", async () => {
    const response = await create({ ...postgresV1, dialect: "mysql" });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe("ValidationError");
  });

  it("rejects a column without a data type", async () => {
    const response = await create({
      name: "Broken",
      dialect: "postgres",
      tables: [{ name: "users", columns: [{ name: "id", nullable: false }] }],
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: expect.stringContaining("dataType") })]),
    );
  });

  it("rejects malformed JSON", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/schemas",
      headers: { "content-type": "application/json" },
      payload: "{ not json",
    });

    expect(response.statusCode).toBe(400);
  });

  it("rejects a comparison with missing ids", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/schemas/compare",
      payload: { sourceId: "x" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe("ValidationError");
  });

  it("rejects a comparison referencing an unknown snapshot", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/schemas/compare",
      payload: { sourceId: "nope", targetId: "nope" },
    });

    expect(response.statusCode).toBe(404);
    expect(response.json().error).toBe("SnapshotNotFound");
  });

  it("rejects a comparison across dialects", async () => {
    const postgres = (await create(postgresV1)).json();
    const mongo = (await create(mongoV1)).json();

    const response = await app.inject({
      method: "POST",
      url: "/api/schemas/compare",
      payload: { sourceId: postgres.id, targetId: mongo.id },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe("DialectMismatch");
  });
});
