import { join, resolve } from "node:path";

/** Default JSONL file lives at <repo-root>/data/snapshots.jsonl. */
export function defaultSnapshotPath(): string {
  if (process.env.MIGRACRAFT_SNAPSHOTS_FILE) {
    return resolve(process.env.MIGRACRAFT_SNAPSHOTS_FILE);
  }
  const dataDir = process.env.MIGRACRAFT_DATA_DIR ?? resolve(__dirname, "../../../data");
  return join(dataDir, "snapshots.jsonl");
}

export function httpPort(): number {
  const value = Number(process.env.PORT ?? 3000);
  return Number.isInteger(value) && value > 0 && value < 65536 ? value : 3000;
}
