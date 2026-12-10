import { HttpError } from "./errors";
import type { Dialect, SchemaSnapshot } from "./models";

export type EntityKind = "table" | "collection";

export interface NormalizedField {
  name: string;
  type: string;
  nullable: boolean;
  required: boolean;
  primaryKey: boolean;
  unique: boolean;
  defaultValue: unknown;
}

export interface NormalizedEntity {
  name: string;
  kind: EntityKind;
  fields: Map<string, NormalizedField>;
}

export interface EntitySummary {
  name: string;
  kind: EntityKind;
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
  kind: EntityKind;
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

const COMPARED_PROPERTIES = [
  "type",
  "nullable",
  "required",
  "primaryKey",
  "unique",
  "defaultValue",
] as const;

/** Flatten either dialect into the same logical shape for comparison. */
export function normalizeSnapshot(snapshot: SchemaSnapshot): Map<string, NormalizedEntity> {
  const entities = new Map<string, NormalizedEntity>();

  if (snapshot.schema.dialect === "postgres") {
    for (const table of snapshot.schema.tables) {
      const primaryKey = new Set(table.primaryKey ?? []);
      const fields = new Map<string, NormalizedField>();
      for (const column of table.columns) {
        fields.set(column.name, {
          name: column.name,
          type: column.dataType,
          nullable: column.nullable,
          required: !column.nullable,
          primaryKey: column.primaryKey === true || primaryKey.has(column.name),
          unique: column.unique === true,
          defaultValue: column.defaultValue ?? null,
        });
      }
      entities.set(table.name, { name: table.name, kind: "table", fields });
    }
  } else {
    for (const collection of snapshot.schema.collections) {
      const fields = new Map<string, NormalizedField>();
      for (const field of collection.fields) {
        fields.set(field.name, {
          name: field.name,
          type: field.type,
          nullable: !field.required,
          required: field.required,
          primaryKey: false,
          unique: field.unique === true,
          defaultValue: field.defaultValue ?? null,
        });
      }
      entities.set(collection.name, { name: collection.name, kind: "collection", fields });
    }
  }

  return entities;
}

function valuesEqual(before: unknown, after: unknown): boolean {
  return JSON.stringify(before ?? null) === JSON.stringify(after ?? null);
}

export function compareSnapshots(source: SchemaSnapshot, target: SchemaSnapshot): ComparisonResult {
  if (source.schema.dialect !== target.schema.dialect) {
    throw new HttpError(
      400,
      `Cannot compare a '${source.dialect}' snapshot with a '${target.dialect}' snapshot`,
      "DialectMismatch",
    );
  }

  const before = normalizeSnapshot(source);
  const after = normalizeSnapshot(target);
  const added: EntitySummary[] = [];
  const removed: EntitySummary[] = [];
  const modified: ModifiedEntity[] = [];

  for (const [name, entity] of after) {
    if (!before.has(name)) {
      added.push({ name, kind: entity.kind, fieldCount: entity.fields.size });
    }
  }

  for (const [name, entity] of before) {
    if (!after.has(name)) {
      removed.push({ name, kind: entity.kind, fieldCount: entity.fields.size });
    }
  }

  for (const [name, oldEntity] of before) {
    const newEntity = after.get(name);
    if (!newEntity) continue;

    const addedFields = [...newEntity.fields.keys()].filter((field) => !oldEntity.fields.has(field));
    const removedFields = [...oldEntity.fields.keys()].filter((field) => !newEntity.fields.has(field));
    const modifiedFields: FieldDifference[] = [];

    for (const [fieldName, oldField] of oldEntity.fields) {
      const newField = newEntity.fields.get(fieldName);
      if (!newField) continue;
      for (const property of COMPARED_PROPERTIES) {
        const oldValue = oldField[property];
        const newValue = newField[property];
        if (!valuesEqual(oldValue, newValue)) {
          modifiedFields.push({
            field: fieldName,
            property,
            before: oldValue ?? null,
            after: newValue ?? null,
          });
        }
      }
    }

    if (addedFields.length > 0 || removedFields.length > 0 || modifiedFields.length > 0) {
      modified.push({ name, kind: newEntity.kind, addedFields, removedFields, modifiedFields });
    }
  }

  return {
    source: { id: source.id, name: source.name },
    target: { id: target.id, name: target.name },
    dialect: source.dialect,
    summary: {
      addedEntities: added.length,
      removedEntities: removed.length,
      modifiedEntities: modified.length,
      addedFields: added.reduce((total, entity) => total + entity.fieldCount, 0)
        + modified.reduce((total, entity) => total + entity.addedFields.length, 0),
      removedFields: removed.reduce((total, entity) => total + entity.fieldCount, 0)
        + modified.reduce((total, entity) => total + entity.removedFields.length, 0),
      modifiedFields: modified.reduce((total, entity) => total + entity.modifiedFields.length, 0),
    },
    added,
    removed,
    modified,
  };
}
