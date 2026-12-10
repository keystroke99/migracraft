import type { SchemaSnapshot } from "./types";

export function entityCount(snapshot: SchemaSnapshot): number {
  return snapshot.schema.dialect === "postgres"
    ? snapshot.schema.tables.length
    : snapshot.schema.collections.length;
}

export function fieldCount(snapshot: SchemaSnapshot): number {
  return snapshot.schema.dialect === "postgres"
    ? snapshot.schema.tables.reduce((total, table) => total + table.columns.length, 0)
    : snapshot.schema.collections.reduce((total, collection) => total + collection.fields.length, 0);
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}

export function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
