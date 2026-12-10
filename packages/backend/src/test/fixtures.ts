import type { CreateSnapshotInput, SchemaSnapshot } from "../models";

export const postgresV1: CreateSnapshotInput = {
  name: "Core schema v1",
  description: "Initial relational schema",
  dialect: "postgres",
  tables: [
    {
      name: "users",
      schema: "public",
      columns: [
        { name: "id", dataType: "uuid", nullable: false, primaryKey: true },
        { name: "email", dataType: "text", nullable: false, unique: true },
        { name: "created_at", dataType: "timestamptz", nullable: false, defaultValue: "now()" },
      ],
      primaryKey: ["id"],
    },
    {
      name: "orders",
      schema: "public",
      columns: [
        { name: "id", dataType: "uuid", nullable: false, primaryKey: true },
        { name: "user_id", dataType: "uuid", nullable: false },
        { name: "total_cents", dataType: "integer", nullable: false },
      ],
      primaryKey: ["id"],
    },
  ],
};

export const postgresV2: CreateSnapshotInput = {
  name: "Core schema v2",
  description: "Adds products, drops orders, evolves users",
  dialect: "postgres",
  tables: [
    {
      name: "users",
      schema: "public",
      columns: [
        { name: "id", dataType: "uuid", nullable: false, primaryKey: true },
        { name: "email", dataType: "citext", nullable: false, unique: true },
        { name: "created_at", dataType: "timestamptz", nullable: false, defaultValue: "now()" },
        { name: "display_name", dataType: "text", nullable: true },
      ],
      primaryKey: ["id"],
    },
    {
      name: "products",
      schema: "public",
      columns: [
        { name: "id", dataType: "uuid", nullable: false, primaryKey: true },
        { name: "sku", dataType: "text", nullable: false, unique: true },
        { name: "price_cents", dataType: "integer", nullable: false },
      ],
      primaryKey: ["id"],
    },
  ],
};

export const mongoV1: CreateSnapshotInput = {
  name: "Document schema v1",
  dialect: "mongodb",
  collections: [
    {
      name: "customers",
      fields: [
        { name: "_id", type: "objectId", required: true },
        { name: "email", type: "string", required: true, unique: true },
        { name: "age", type: "number", required: false },
      ],
    },
  ],
};

export const mongoV2: CreateSnapshotInput = {
  name: "Document schema v2",
  dialect: "mongodb",
  collections: [
    {
      name: "customers",
      fields: [
        { name: "_id", type: "objectId", required: true },
        { name: "email", type: "string", required: true, unique: true },
        { name: "age", type: "string", required: false },
        { name: "tags", type: "array<string>", required: false },
      ],
    },
    {
      name: "sessions",
      fields: [
        { name: "_id", type: "objectId", required: true },
        { name: "token", type: "string", required: true },
      ],
    },
  ],
};

export function toSnapshot(input: CreateSnapshotInput, id: string): SchemaSnapshot {
  return {
    id,
    name: input.name,
    description: input.description,
    dialect: input.dialect,
    createdAt: "2026-01-01T00:00:00.000Z",
    schema: input.dialect === "postgres"
      ? { dialect: "postgres", tables: input.tables }
      : { dialect: "mongodb", collections: input.collections },
  };
}
