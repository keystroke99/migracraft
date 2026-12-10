import type {
  ComparisonResult,
  CreateSnapshotInput,
  SchemaSnapshot,
  SnapshotListResponse,
  Stats,
} from "./types";

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, "") ?? "";

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unexpected error";
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });
  } catch {
    throw new ApiError("Cannot reach the Migracraft API. Is the backend running?", 0);
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const body = payload as { message?: string; issues?: Array<{ path: string; message: string }> } | null;
    const details = body?.issues?.length
      ? ` (${body.issues.map((issue) => issue.path || "body").join(", ")})`
      : "";
    throw new ApiError(body?.message ?? `Request failed with status ${response.status}${details}`, response.status);
  }
  return payload as T;
}

export const api = {
  listSnapshots: () => request<SnapshotListResponse>("/api/schemas"),
  getSnapshot: (id: string) => request<SchemaSnapshot>(`/api/schemas/${encodeURIComponent(id)}`),
  createSnapshot: (input: CreateSnapshotInput) =>
    request<SchemaSnapshot>("/api/schemas", { method: "POST", body: JSON.stringify(input) }),
  compare: (sourceId: string, targetId: string) =>
    request<ComparisonResult>("/api/schemas/compare", {
      method: "POST",
      body: JSON.stringify({ sourceId, targetId }),
    }),
  stats: () => request<Stats>("/api/stats"),
};
