import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "../api";
import { Badge, EmptyState, ErrorBanner, LoadingState, PageHeader, StatCard } from "../components/ui";
import { entityCount, fieldCount, formatDate } from "../format";
import { demoSnapshots } from "../samples";
import type { SchemaSnapshot, Stats } from "../types";

export function Dashboard() {
  const [snapshots, setSnapshots] = useState<SchemaSnapshot[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, summary] = await Promise.all([api.listSnapshots(), api.stats()]);
      setSnapshots(list.items);
      setStats(summary);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function loadDemo() {
    setBusy(true);
    setError(null);
    try {
      for (const sample of demoSnapshots) {
        await api.createSnapshot(sample);
      }
      await load();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const newest = snapshots[0]?.id;
  const second = snapshots[1]?.id;
  const comparisonTarget = (id: string) => (id === newest ? second ?? "" : newest ?? "");

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Schema dashboard"
        description="Inspect saved schema snapshots and compare versions locally."
        actions={
          <>
            <button className="button secondary" onClick={() => void load()} disabled={loading}>
              Refresh
            </button>
            <button className="button primary" onClick={() => void loadDemo()} disabled={busy}>
              {busy ? "Loading…" : "Load demo snapshots"}
            </button>
          </>
        }
      />

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {stats && (
        <section className="stats-grid" aria-label="Statistics">
          <StatCard label="Snapshots" value={stats.snapshots} hint="Saved locally" />
          <StatCard label="Tables" value={stats.tables} hint="PostgreSQL style" />
          <StatCard label="Collections" value={stats.collections} hint="MongoDB style" />
          <StatCard label="Fields" value={stats.fields} hint="Across all snapshots" />
        </section>
      )}

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Saved snapshots</h2>
            <p className="panel-subtitle">Newest first · stored as JSONL on this machine</p>
          </div>
          <span className="count-pill">{snapshots.length}</span>
        </div>

        {loading && snapshots.length === 0 ? (
          <LoadingState label="Loading snapshots…" />
        ) : snapshots.length === 0 ? (
          <EmptyState
            title="No snapshots yet"
            description="Load the two synthetic demo snapshots to see the dashboard and comparison in action."
            action={
              <button className="button primary" onClick={() => void loadDemo()} disabled={busy}>
                {busy ? "Loading…" : "Load demo snapshots"}
              </button>
            }
          />
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Dialect</th>
                  <th>Entities</th>
                  <th>Fields</th>
                  <th>Created</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {snapshots.map((snapshot) => (
                  <tr key={snapshot.id}>
                    <td>
                      <a className="row-title" href={`#/schemas/${snapshot.id}`}>{snapshot.name}</a>
                      {snapshot.description && <div className="row-description">{snapshot.description}</div>}
                    </td>
                    <td><Badge tone={snapshot.dialect}>{snapshot.dialect}</Badge></td>
                    <td>{entityCount(snapshot)}</td>
                    <td>{fieldCount(snapshot)}</td>
                    <td className="muted">{formatDate(snapshot.createdAt)}</td>
                    <td className="align-right">
                      <div className="row-actions">
                        <a className="link-button" href={`#/schemas/${snapshot.id}`}>View</a>
                        <a
                          className="link-button"
                          href={`#/compare?source=${snapshot.id}&target=${comparisonTarget(snapshot.id)}`}
                        >
                          Compare
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
