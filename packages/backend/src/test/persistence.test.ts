import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "../app";
import { JsonlSnapshotStore } from "../storage/jsonl";
import { postgresV1 } from "./fixtures";

const apps: FastifyInstance[] = [];
let directory: string | undefined;

afterEach(async () => {
  for (const app of apps.splice(0)) await app.close();
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = undefined;
});

async function newApp(filePath: string): Promise<FastifyInstance> {
  const app = await buildApp({ store: new JsonlSnapshotStore(filePath), logger: false });
  apps.push(app);
  return app;
}

describe("JSONL persistence", () => {
  it("keeps snapshots available after a backend restart", async () => {
    directory = await mkdtemp(join(tmpdir(), "migracraft-persistence-"));
    const filePath = join(directory, "snapshots.jsonl");

    const firstRun = await buildApp({
      store: new JsonlSnapshotStore(filePath),
      logger: false,
    });
    const created = await firstRun.inject({
      method: "POST",
      url: "/api/schemas",
      payload: postgresV1,
    });
    expect(created.statusCode).toBe(201);

    await firstRun.close();

    const secondRun = await newApp(filePath);
    const list = await secondRun.inject({ method: "GET", url: "/api/schemas" });
    expect(list.json().total).toBe(1);

    const detail = await secondRun.inject({
      method: "GET",
      url: `/api/schemas/${created.json().id}`,
    });
    expect(detail.statusCode).toBe(200);
    expect(detail.json()).toEqual(created.json());
  });

  it("writes exactly one JSON object per line", async () => {
    directory = await mkdtemp(join(tmpdir(), "migracraft-jsonl-"));
    const filePath = join(directory, "snapshots.jsonl");
    const app = await newApp(filePath);

    await app.inject({ method: "POST", url: "/api/schemas", payload: postgresV1 });
    await app.inject({ method: "POST", url: "/api/schemas", payload: postgresV1 });

    const lines = (await readFile(filePath, "utf8")).trim().split("\n");
    expect(lines).toHaveLength(2);
    for (const line of lines) {
      expect(() => JSON.parse(line)).not.toThrow();
    }
  });
});
