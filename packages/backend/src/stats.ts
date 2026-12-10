import type { SchemaSnapshot } from "./models";

export interface Stats {
  snapshots: number;
  byDialect: Record<"postgres" | "mongodb", number>;
  tables: number;
  collections: number;
  fields: number;
  latestSnapshotAt: string | null;
}

export function computeStats(snapshots: SchemaSnapshot[]): Stats {
  const stats: Stats = {
    snapshots: snapshots.length,
    byDialect: { postgres: 0, mongodb: 0 },
    tables: 0,
    collections: 0,
    fields: 0,
    latestSnapshotAt: null,
  };

  for (const snapshot of snapshots) {
    stats.byDialect[snapshot.dialect] += 1;
    if (snapshot.schema.dialect === "postgres") {
      stats.tables += snapshot.schema.tables.length;
      stats.fields += snapshot.schema.tables.reduce((total, table) => total + table.columns.length, 0);
    } else {
      stats.collections += snapshot.schema.collections.length;
      stats.fields += snapshot.schema.collections.reduce((total, collection) => total + collection.fields.length, 0);
    }
    if (stats.latestSnapshotAt === null || snapshot.createdAt > stats.latestSnapshotAt) {
      stats.latestSnapshotAt = snapshot.createdAt;
    }
  }

  return stats;
}
