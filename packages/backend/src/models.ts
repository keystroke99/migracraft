/** Core domain models for schema snapshots (milestone 1). */

export type Dialect = "postgres" | "mongodb";

export interface PostgresColumn {
  name: string;
  dataType: string;
  nullable: boolean;
  primaryKey?: boolean;
  unique?: boolean;
  defaultValue?: string | null;
}

export interface PostgresIndex {
  name: string;
  columns: string[];
  unique?: boolean;
}

export interface PostgresTable {
  name: string;
  schema?: string;
  columns: PostgresColumn[];
  primaryKey?: string[];
  indexes?: PostgresIndex[];
}

export interface PostgresSchema {
  dialect: "postgres";
  tables: PostgresTable[];
}

export interface MongoField {
  name: string;
  type: string;
  required: boolean;
  unique?: boolean;
  defaultValue?: unknown;
}

export interface MongoIndex {
  name: string;
  fields: string[];
  unique?: boolean;
}

export interface MongoCollection {
  name: string;
  fields: MongoField[];
  indexes?: MongoIndex[];
}

export interface MongoSchema {
  dialect: "mongodb";
  collections: MongoCollection[];
}

export type SchemaDefinition = PostgresSchema | MongoSchema;

export interface SchemaSnapshot {
  id: string;
  name: string;
  description?: string;
  dialect: Dialect;
  createdAt: string;
  schema: SchemaDefinition;
}

/** Request body accepted by POST /api/schemas. The server assigns id/createdAt. */
export type CreateSnapshotInput =
  | { name: string; description?: string; dialect: "postgres"; tables: PostgresTable[] }
  | { name: string; description?: string; dialect: "mongodb"; collections: MongoCollection[] };
