export type Dialect = "postgres" | "mongodb";

export interface PostgresColumn {
  name: string;
  dataType: string;
  nullable: boolean;
  primaryKey?: boolean;
  unique?: boolean;
  defaultValue?: string | null;
}

export interface PostgresTable {
  name: string;
  schema?: string;
  columns: PostgresColumn[];
  primaryKey?: string[];
  indexes?: Array<{ name: string; columns: string[]; unique?: boolean }>;
}

export interface MongoField {
  name: string;
  type: string;
  required: boolean;
  unique?: boolean;
  defaultValue?: unknown;
}

export interface MongoCollection {
  name: string;
  fields: MongoField[];
  indexes?: Array<{ name: string; fields: string[]; unique?: boolean }>;
}

export interface SchemaSnapshot {
  id: string;
  name: string;
  description?: string;
  dialect: Dialect;
  createdAt: string;
  schema:
    | { dialect: "postgres"; tables: PostgresTable[] }
    | { dialect: "mongodb"; collections: MongoCollection[] };
}

export type CreateSnapshotInput =
  | { name: string; description?: string; dialect: "postgres"; tables: PostgresTable[] }
  | { name: string; description?: string; dialect: "mongodb"; collections: MongoCollection[] };

export interface SnapshotListResponse {
  items: SchemaSnapshot[];
  total: number;
}

export interface Stats {
  snapshots: number;
  byDialect: Record<Dialect, number>;
  tables: number;
  collections: number;
  fields: number;
  latestSnapshotAt: string | null;
}

export interface EntitySummary {
  name: string;
  kind: "table" | "collection";
  fieldCount: number;
}

export interface FieldDifference {
  field: string;
  property: string;
  before: unknown;
  after: unknown;
}

export interface ModifiedEntity {
  name: string;
  kind: "table" | "collection";
  addedFields: string[];
  removedFields: string[];
  modifiedFields: FieldDifference[];
}

export interface ComparisonResult {
  source: { id: string; name: string };
  target: { id: string; name: string };
  dialect: Dialect;
  summary: {
    addedEntities: number;
    removedEntities: number;
    modifiedEntities: number;
    addedFields: number;
    removedFields: number;
    modifiedFields: number;
  };
  added: EntitySummary[];
  removed: EntitySummary[];
  modified: ModifiedEntity[];
}
