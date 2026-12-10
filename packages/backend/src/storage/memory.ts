import type { SchemaSnapshot } from "../models";
import type { SnapshotStore } from "./store";

/** In-memory implementation used by tests and useful for ephemeral runs. */
export class MemorySnapshotStore implements SnapshotStore {
  private readonly snapshots = new Map<string, SchemaSnapshot>();

  async init(): Promise<void> {}

  async save(snapshot: SchemaSnapshot): Promise<SchemaSnapshot> {
    this.snapshots.set(snapshot.id, snapshot);
    return snapshot;
  }

  async list(): Promise<SchemaSnapshot[]> {
    return [...this.snapshots.values()];
  }

  async getById(id: string): Promise<SchemaSnapshot | null> {
    return this.snapshots.get(id) ?? null;
  }
}
