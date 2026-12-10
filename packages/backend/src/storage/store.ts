import type { SchemaSnapshot } from "../models";

/** Persistence boundary. Any implementation (JSONL, database, ...) can be injected. */
export interface SnapshotStore {
  init(): Promise<void>;
  save(snapshot: SchemaSnapshot): Promise<SchemaSnapshot>;
  list(): Promise<SchemaSnapshot[]>;
  getById(id: string): Promise<SchemaSnapshot | null>;
}
