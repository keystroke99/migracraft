import { randomUUID } from "node:crypto";
import Fastify, { type FastifyBaseLogger, type FastifyInstance } from "fastify";
import { ZodError } from "zod";
import { compareSnapshots } from "./compare";
import { defaultSnapshotPath } from "./config";
import { HttpError, SnapshotNotFoundError } from "./errors";
import type { CreateSnapshotInput, SchemaSnapshot } from "./models";
import { computeStats } from "./stats";
import { JsonlSnapshotStore } from "./storage/jsonl";
import type { SnapshotStore } from "./storage/store";
import { compareSchema, createSnapshotSchema, idSchema } from "./validation";

export interface BuildAppOptions {
  /** Inject any SnapshotStore implementation; defaults to the local JSONL store. */
  store?: SnapshotStore;
  /** Pass false to silence logging (useful in tests). */
  logger?: FastifyBaseLogger | false;
}

const byNewest = (a: SchemaSnapshot, b: SchemaSnapshot): number =>
  b.createdAt.localeCompare(a.createdAt);

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify(
    options.logger === undefined
      ? { logger: { level: process.env.LOG_LEVEL ?? "info" } }
      : options.logger === false
        ? { logger: false }
        : { loggerInstance: options.logger },
  );

  const store = options.store ?? new JsonlSnapshotStore(defaultSnapshotPath(), app.log);
  await store.init();

  app.setErrorHandler((error: unknown, request, reply) => {
    if (error instanceof ZodError) {
      return reply.code(400).send({
        error: "ValidationError",
        message: "Invalid request payload",
        issues: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    if (error instanceof HttpError) {
      return reply.code(error.statusCode).send({
        error: error.code,
        message: error.message,
      });
    }

    if (error instanceof Error) {
      const statusCode = (error as Error & { statusCode?: number }).statusCode;
      if (typeof statusCode === "number" && statusCode >= 400 && statusCode < 500) {
        return reply.code(statusCode).send({
          error: "BadRequest",
          message: error.message,
        });
      }
      request.log.error(error);
    } else {
      request.log.error({ error }, "Unexpected non-error failure");
    }

    return reply.code(500).send({
      error: "InternalServerError",
      message: "Unexpected server error",
    });
  });

  app.setNotFoundHandler((request, reply) => {
    return reply.code(404).send({
      error: "NotFound",
      message: `Route ${request.method} ${request.url} not found`,
    });
  });

  app.get("/health", async () => ({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  }));

  app.post("/api/schemas", async (request, reply) => {
    const input: CreateSnapshotInput = createSnapshotSchema.parse(request.body);
    const snapshot: SchemaSnapshot = {
      id: randomUUID(),
      name: input.name,
      description: input.description,
      dialect: input.dialect,
      createdAt: new Date().toISOString(),
      schema: input.dialect === "postgres"
        ? { dialect: "postgres", tables: input.tables }
        : { dialect: "mongodb", collections: input.collections },
    };
    await store.save(snapshot);
    return reply.code(201).send(snapshot);
  });

  app.get("/api/schemas", async () => {
    const items = (await store.list()).sort(byNewest);
    return { items, total: items.length };
  });

  app.post("/api/schemas/compare", async (request) => {
    const { sourceId, targetId } = compareSchema.parse(request.body);
    const [source, target] = await Promise.all([
      store.getById(sourceId),
      store.getById(targetId),
    ]);
    if (!source) throw new SnapshotNotFoundError(sourceId);
    if (!target) throw new SnapshotNotFoundError(targetId);
    return compareSnapshots(source, target);
  });

  app.get("/api/schemas/:id", async (request) => {
    const { id } = request.params as { id: string };
    const snapshot = await store.getById(idSchema.parse(id));
    if (!snapshot) throw new SnapshotNotFoundError(id);
    return snapshot;
  });

  app.get("/api/stats", async () => computeStats(await store.list()));

  return app;
}
