import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "../app";
import { compareSnapshots } from "../compare";
import { MemorySnapshotStore } from "../storage/memory";
import { mongoV1, mongoV2, postgresV1, postgresV2, toSnapshot } from "./fixtures";

let app: FastifyInstance | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe("compareSnapshots - PostgreSQL style", () => {
  const result = compareSnapshots(
    toSnapshot(postgresV1, "v1"),
    toSnapshot(postgresV2, "v2"),
  );

  it("detects added and removed tables", () => {
    expect(result.added).toEqual([{ name: "products", kind: "table", fieldCount: 3 }]);
    expect(result.removed).toEqual([{ name: "orders", kind: "table", fieldCount: 3 }]);
  });

  it("detects added, removed and modified fields", () => {
    const users = result.modified.find((entity) => entity.name === "users");

    expect(users?.kind).toBe("table");
    expect(users?.addedFields).toEqual(["display_name"]);
    expect(users?.removedFields).toEqual([]);
    expect(users?.modifiedFields).toContainEqual({
      field: "email",
      property: "type",
      before: "text",
      after: "citext",
    });
  });

  it("produces summary counts", () => {
    expect(result.summary).toEqual({
      addedEntities: 1,
      removedEntities: 1,
      modifiedEntities: 1,
      addedFields: 4,
      removedFields: 3,
      modifiedFields: 1,
    });
  });

  it("reports no differences for identical snapshots", () => {
    const same = compareSnapshots(
      toSnapshot(postgresV1, "v1"),
      toSnapshot(postgresV1, "v2"),
    );

    expect(same.summary).toEqual({
      addedEntities: 0,
      removedEntities: 0,
      modifiedEntities: 0,
      addedFields: 0,
      removedFields: 0,
      modifiedFields: 0,
    });
  });
});

describe("compareSnapshots - MongoDB style", () => {
  const result = compareSnapshots(toSnapshot(mongoV1, "m1"), toSnapshot(mongoV2, "m2"));

  it("detects added collections and changed fields", () => {
    expect(result.dialect).toBe("mongodb");
    expect(result.added).toEqual([{ name: "sessions", kind: "collection", fieldCount: 2 }]);
    expect(result.removed).toEqual([]);

    const customers = result.modified.find((entity) => entity.name === "customers");
    expect(customers?.kind).toBe("collection");
    expect(customers?.addedFields).toEqual(["tags"]);
    expect(customers?.modifiedFields).toContainEqual({
      field: "age",
      property: "type",
      before: "number",
      after: "string",
    });
  });
});

describe("POST /api/schemas/compare", () => {
  it("compares two saved snapshots through the API", async () => {
    app = await buildApp({ store: new MemorySnapshotStore(), logger: false });
    const source = (await app.inject({
      method: "POST",
      url: "/api/schemas",
      payload: postgresV1,
    })).json();
    const target = (await app.inject({
      method: "POST",
      url: "/api/schemas",
      payload: postgresV2,
    })).json();

    const response = await app.inject({
      method: "POST",
      url: "/api/schemas/compare",
      payload: { sourceId: source.id, targetId: target.id },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.source.name).toBe("Core schema v1");
    expect(body.target.name).toBe("Core schema v2");
    expect(body.summary.modifiedEntities).toBe(1);
    expect(body.added.map((entity: { name: string }) => entity.name)).toEqual(["products"]);
    expect(body.removed.map((entity: { name: string }) => entity.name)).toEqual(["orders"]);
  });
});
