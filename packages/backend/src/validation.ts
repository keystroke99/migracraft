import { z } from "zod";

const postgresColumnSchema = z.object({
  name: z.string().min(1),
  dataType: z.string().min(1),
  nullable: z.boolean(),
  primaryKey: z.boolean().optional(),
  unique: z.boolean().optional(),
  defaultValue: z.union([z.string(), z.null()]).optional(),
});

const postgresTableSchema = z.object({
  name: z.string().min(1),
  schema: z.string().min(1).optional(),
  columns: z.array(postgresColumnSchema),
  primaryKey: z.array(z.string().min(1)).optional(),
  indexes: z.array(z.object({
    name: z.string().min(1),
    columns: z.array(z.string().min(1)),
    unique: z.boolean().optional(),
  })).optional(),
});

const mongoFieldSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  required: z.boolean(),
  unique: z.boolean().optional(),
  defaultValue: z.unknown().optional(),
});

const mongoCollectionSchema = z.object({
  name: z.string().min(1),
  fields: z.array(mongoFieldSchema),
  indexes: z.array(z.object({
    name: z.string().min(1),
    fields: z.array(z.string().min(1)),
    unique: z.boolean().optional(),
  })).optional(),
});

export const schemaDefinitionSchema = z.discriminatedUnion("dialect", [
  z.object({ dialect: z.literal("postgres"), tables: z.array(postgresTableSchema) }),
  z.object({ dialect: z.literal("mongodb"), collections: z.array(mongoCollectionSchema) }),
]);

export const createSnapshotSchema = z.discriminatedUnion("dialect", [
  z.object({
    name: z.string().min(1, "name is required").max(120),
    description: z.string().max(500).optional(),
    dialect: z.literal("postgres"),
    tables: z.array(postgresTableSchema),
  }),
  z.object({
    name: z.string().min(1, "name is required").max(120),
    description: z.string().max(500).optional(),
    dialect: z.literal("mongodb"),
    collections: z.array(mongoCollectionSchema),
  }),
]);

export const snapshotSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  dialect: z.enum(["postgres", "mongodb"]),
  createdAt: z.string().min(1),
  schema: schemaDefinitionSchema,
});

export const idSchema = z.string().min(1, "snapshot id is required");

export const compareSchema = z.object({
  sourceId: z.string().min(1, "sourceId is required"),
  targetId: z.string().min(1, "targetId is required"),
});
