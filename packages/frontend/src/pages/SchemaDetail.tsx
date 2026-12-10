import { useEffect, useState } from "react";
import { api, errorMessage } from "../api";
import { Badge, ErrorState, LoadingState, PageHeader } from "../components/ui";
import { entityCount, fieldCount, formatDate, formatValue } from "../format";
import type { SchemaSnapshot } from "../types";

export function SchemaDetail({ id }: { id: string }) {
  const [snapshot, setSnapshot] = useState<SchemaSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api.getSnapshot(id)
      .then((result) => { if (active) setSnapshot(result); })
      .catch((cause: unknown) => { if (active) setError(errorMessage(cause)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (loading) return <LoadingState label="Loading snapshot…" />;
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;
  if (!snapshot) return <ErrorState message="Snapshot not found." />;

  const schema = snapshot.schema;

  return (
    <>
      <PageHeader
        eyebrow="Snapshot detail"
        title={snapshot.name}
        description={snapshot.description ?? "Saved schema snapshot"}
        actions={
          <>
            <a className="button secondary" href="#/">Back to dashboard</a>
            <a className="button primary" href={`#/compare?source=${snapshot.id}`}>Compare this version</a>
          </>
        }
      />

      <section className="meta-grid">
        <div><span className="meta-label">Snapshot ID</span><code className="meta-value">{snapshot.id}</code></div>
        <div><span className="meta-label">Dialect</span><Badge tone={snapshot.dialect}>{snapshot.dialect}</Badge></div>
        <div><span className="meta-label">Created</span><span className="meta-value">{formatDate(snapshot.createdAt)}</span></div>
        <div><span className="meta-label">Entities / fields</span><span className="meta-value">{entityCount(snapshot)} / {fieldCount(snapshot)}</span></div>
      </section>

      {schema.dialect === "postgres" ? (
        <section className="entity-section">
          <h2>Tables <span className="count-pill">{schema.tables.length}</span></h2>
          <div className="entity-grid">
            {schema.tables.map((table) => (
              <article className="entity-card" key={table.name}>
                <header className="entity-header">
                  <div>
                    <h3>{table.name}</h3>
                    <p className="entity-meta">{table.schema ?? "public"} · {table.columns.length} columns</p>
                  </div>
                  {table.primaryKey?.length ? <span className="chip">PK: {table.primaryKey.join(", ")}</span> : null}
                </header>
                <div className="table-scroll">
                  <table className="data-table compact">
                    <thead>
                      <tr><th>Column</th><th>Type</th><th>Nullable</th><th>Key</th><th>Default</th></tr>
                    </thead>
                    <tbody>
                      {table.columns.map((column) => (
                        <tr key={column.name}>
                          <td><code>{column.name}</code></td>
                          <td><code className="type-code">{column.dataType}</code></td>
                          <td>{column.nullable ? "yes" : "no"}</td>
                          <td>
                            {column.primaryKey
                              ? <Badge tone="modified">PK</Badge>
                              : column.unique
                                ? <Badge tone="neutral">UQ</Badge>
                                : <span className="muted">—</span>}
                          </td>
                          <td className="muted">{formatValue(column.defaultValue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {table.indexes?.length ? (
                  <div className="index-list">Indexes: {table.indexes.map((index) => index.name).join(", ")}</div>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="entity-section">
          <h2>Collections <span className="count-pill">{schema.collections.length}</span></h2>
          <div className="entity-grid">
            {schema.collections.map((collection) => (
              <article className="entity-card" key={collection.name}>
                <header className="entity-header">
                  <div>
                    <h3>{collection.name}</h3>
                    <p className="entity-meta">{collection.fields.length} fields</p>
                  </div>
                </header>
                <div className="table-scroll">
                  <table className="data-table compact">
                    <thead>
                      <tr><th>Field</th><th>Type</th><th>Required</th><th>Unique</th><th>Default</th></tr>
                    </thead>
                    <tbody>
                      {collection.fields.map((field) => (
                        <tr key={field.name}>
                          <td><code>{field.name}</code></td>
                          <td><code className="type-code">{field.type}</code></td>
                          <td>{field.required ? "yes" : "no"}</td>
                          <td>{field.unique ? <Badge tone="neutral">UQ</Badge> : <span className="muted">—</span>}</td>
                          <td className="muted">{formatValue(field.defaultValue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {collection.indexes?.length ? (
                  <div className="index-list">Indexes: {collection.indexes.map((index) => index.name).join(", ")}</div>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
