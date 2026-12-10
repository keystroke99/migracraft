# MIGRACRAFT

MIGRACRAFT is a local-first platform for inspecting database schemas, comparing versions and planning data migrations. This repository contains **milestone 1: a small, runnable foundation** — a Fastify API that stores synthetic schema snapshots in JSONL and a React dashboard that displays and compares them.

> No real database connections are made. All schemas are synthetic, everything runs locally and offline, and no credentials or external services are required.

## What works today

- Fastify API with `GET /health`, snapshot create/list/get, comparison and aggregate statistics.
- Two separate schema representations: PostgreSQL-style (tables/columns) and MongoDB-style (collections/fields).
- Snapshots persisted as newline-delimited JSON at `data/snapshots.jsonl` (survives backend restarts).
- Zod validation with field-level error responses and a documented `SnapshotStore` interface.
- React/Vite dashboard with statistics, snapshot list, detail view and a visual comparison page.
- Unit and integration tests covering endpoints, persistence, comparison and invalid input.

## Not implemented yet (later phases)

Real database connectors, migration planning, batch execution, checkpoints, interrupted-migration recovery and data-consistency validation. The comparison currently covers tables/collections and fields (type, nullability/required, primary key, uniqueness, default value); indexes are stored and displayed but not diffed.

## Requirements

- Node.js 22
- npm 10+

## Install

```bash
npm install
```

## Run locally

Start the backend and frontend together:

```bash
npm run dev
```

- Backend: <http://localhost:3000>
- Frontend: <http://localhost:5173>

The easiest way to try it: open the dashboard and click **Load demo snapshots**. This saves two synthetic PostgreSQL snapshots through the real API. Then open either snapshot's detail view or use the **Compare** page to see the added `products` table, removed `orders` table, added `display_name` field and changed `email` type.

Vite proxies `/api` to the backend during development, so the frontend needs no URL configuration.

### Production build

```bash
npm run build     # compiles backend to dist/ and builds frontend assets
npm start         # starts the compiled backend on port 3000
npm run preview -w @migracraft/frontend   # serves the built frontend
```

If serving the built frontend from a different origin, set `VITE_API_URL` (for example `VITE_API_URL=http://localhost:3000`) before building.

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Backend HTTP port |
| `LOG_LEVEL` | `info` | Pino log level |
| `MIGRACRAFT_DATA_DIR` | `<repo>/data` | Directory holding `snapshots.jsonl` |
| `MIGRACRAFT_SNAPSHOTS_FILE` | — | Exact JSONL file path (overrides the data dir) |
| `VITE_API_URL` | — | Frontend API origin when not using the Vite dev proxy |

## API

All endpoints use JSON. Errors have the shape `{ "error": "...", "message": "...", "issues"?: [...] }`.

### `GET /health`

```json
{ "status": "ok", "uptime": 12.4, "timestamp": "2026-01-01T00:00:00.000Z" }
```

### `POST /api/schemas`

Save a snapshot. The server assigns `id` and `createdAt`. Returns `201`.

PostgreSQL-style body:

```bash
curl -X POST http://localhost:3000/api/schemas \
  -H 'content-type: application/json' \
  -d '{
    "name": "Core schema v1",
    "description": "Initial relational schema",
    "dialect": "postgres",
    "tables": [{
      "name": "users",
      "schema": "public",
      "columns": [
        { "name": "id", "dataType": "uuid", "nullable": false, "primaryKey": true },
        { "name": "email", "dataType": "text", "nullable": false, "unique": true }
      ],
      "primaryKey": ["id"]
    }]
  }'
```

MongoDB-style body:

```bash
curl -X POST http://localhost:3000/api/schemas \
  -H 'content-type: application/json' \
  -d '{
    "name": "Document schema v1",
    "dialect": "mongodb",
    "collections": [{
      "name": "customers",
      "fields": [
        { "name": "_id", "type": "objectId", "required": true },
        { "name": "email", "type": "string", "required": true, "unique": true }
      ]
    }]
  }'
```

### `GET /api/schemas`

Lists snapshots, newest first: `{ "items": [ ... ], "total": 2 }`.

### `GET /api/schemas/:id`

Returns one snapshot, or `404` with `error: "SnapshotNotFound"`.

### `POST /api/schemas/compare`

```bash
curl -X POST http://localhost:3000/api/schemas/compare \
  -H 'content-type: application/json' \
  -d '{"sourceId":"<id-1>","targetId":"<id-2>"}'
```

Returns source/target metadata, a `summary` and three lists:

- `added` / `removed` — entities present only in the target/source, with `fieldCount`.
- `modified` — entities with `addedFields`, `removedFields` and `modifiedFields` entries (`field`, `property`, `before`, `after`).

Comparing snapshots with different dialects returns `400` with `error: "DialectMismatch"`.

### `GET /api/stats`

```json
{
  "snapshots": 2,
  "byDialect": { "postgres": 2, "mongodb": 0 },
  "tables": 4,
  "collections": 0,
  "fields": 11,
  "latestSnapshotAt": "2026-01-01T00:00:00.000Z"
}
```

## Tests and checks

```bash
npm test         # Vitest unit + integration suite
npm run typecheck
npm run build
```

Tests inject an in-memory store or a temporary JSONL file, so they never touch the real data directory.

## Project layout

```
packages/backend/src
  app.ts            Fastify app factory, routes and error handling
  compare.ts        Dialect-normalizing schema comparison
  models.ts         TypeScript domain models
  validation.ts     Zod request/persistence schemas
  stats.ts          Aggregate statistics
  config.ts         Port and storage path configuration
  storage/          SnapshotStore interface + JSONL and in-memory implementations
  test/             Vitest suites
packages/frontend/src
  App.tsx           Minimal hash-based routing
  api.ts            Typed API client
  pages/            Dashboard, snapshot detail, comparison
  components/       Layout and shared UI states
  samples.ts        Synthetic demo snapshots
data/               JSONL persistence (created at runtime, gitignored)
```
