export class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly code: string = "Error",
  ) {
    super(message);
    this.name = code;
  }
}

export class SnapshotNotFoundError extends HttpError {
  constructor(id: string) {
    super(404, `Snapshot '${id}' was not found`, "SnapshotNotFound");
  }
}
