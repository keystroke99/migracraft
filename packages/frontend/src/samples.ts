import type { CreateSnapshotInput } from "./types";

/** Synthetic schemas used by the dashboard's one-click demo. No real databases involved. */
export const demoSnapshots: CreateSnapshotInput[] = [
  {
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
  },
  {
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
  },
];
