import { appendFile, mkdir, open, readFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { SchemaSnapshot } from "../models";
import { snapshotSchema } from "../validation";
import type { SnapshotStore } from "./store";

interface WarnLogger {
  warn: (...args: any[]) => void;
}

/** Append-only JSON Lines store. One snapshot per line, in insertion order. */
export class JsonlSnapshotStore implements SnapshotStore {
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(
    private readonly filePath: string,
    private readonly logger?: WarnLogger,
  ) {}

  async init(): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    const handle = await open(this.filePath, "a");
    await handle.close();
  }

  async save(snapshot: SchemaSnapshot): Promise<SchemaSnapshot> {
    const line = `${JSON.stringify(snapshot)}\n`;
    // Serialize writes so concurrent requests cannot interleave lines.
    const write = this.writeQueue.then(() => appendFile(this.filePath, line, "utf8"));
    this.writeQueue = write.catch(() => undefined);
    await write;
    return snapshot;
  }

  async list(): Promise<SchemaSnapshot[]> {
    let contents: string;
    try {
      contents = await readFile(this.filePath, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw error;
    }

    const snapshots: SchemaSnapshot[] = [];
    for (const [index, line] of contents.split(/\r?\n/).entries()) {
      if (!line.trim()) continue;
      try {
        snapshots.push(snapshotSchema.parse(JSON.parse(line)));
      } catch (error) {
        this.logger?.warn({ error, line: index + 1 }, "Skipping malformed snapshot record");
      }
    }
    return snapshots;
  }

  async getById(id: string): Promise<SchemaSnapshot | null> {
    return (await this.list()).find((snapshot) => snapshot.id === id) ?? null;
  }
}
