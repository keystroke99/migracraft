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

describe("schema snapshot creation", () => {
  it("saves a PostgreSQL-style snapshot and assigns identity fields", async () => {
    const response = await create(postgresV1);

    expect(response.statusCode).toBe(201);
    const snapshot = response.json();
    expect(snapshot.id).toEqual(expect.any(String));
    expect(snapshot.createdAt).toEqual(expect.any(String));
    expect(snapshot.dialect).toBe("postgres");
    expect(snapshot.schema.tables[0].columns[0]).toMatchObject({
      name: "id",
      dataType: "uuid",
      nullable: false,
    });
  });

  it("saves a MongoDB-style snapshot as a separate representation", async () => {
    const response = await create(mongoV1);

    expect(response.statusCode).toBe(201);
    const snapshot = response.json();
    expect(snapshot.dialect).toBe("mongodb");
    expect(snapshot.schema.collections[0].fields[0]).toMatchObject({
      name: "_id",
      type: "objectId",
      required: true,
    });
    expect(snapshot.schema.tables).toBeUndefined();
  });
});

describe("schema retrieval", () => {
  it("lists saved snapshots with a total", async () => {
    await create(postgresV1);
    await create(mongoV1);

    const response = await app.inject({ method: "GET", url: "/api/schemas" });

    expect(response.statusCode).toBe(200);
    expect(response.json().total).toBe(2);
    expect(response.json().items).toHaveLength(2);
  });

  it("returns an empty list when no snapshots exist", async () => {
    const response = await app.inject({ method: "GET", url: "/api/schemas" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ items: [], total: 0 });
  });

  it("gets a snapshot by id", async () => {
    const created = (await create(postgresV1)).json();

    const response = await app.inject({ method: "GET", url: `/api/schemas/${created.id}` });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(created);
  });

  it("returns 404 for an unknown id", async () => {
    const response = await app.inject({ method: "GET", url: "/api/schemas/missing-id" });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ error: "SnapshotNotFound" });
  });

  it("computes aggregate statistics", async () => {
    await create(postgresV1);
    await create(mongoV1);

    const response = await app.inject({ method: "GET", url: "/api/stats" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      snapshots: 2,
      byDialect: { postgres: 1, mongodb: 1 },
      tables: 2,
      collections: 1,
      fields: 9,
    });
  });
});
