import { useEffect, useState, type ReactNode } from "react";
import { api, errorMessage } from "../api";
import {
  Badge,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
  StatCard,
} from "../components/ui";
import { formatValue } from "../format";
import type { ComparisonResult, SchemaSnapshot } from "../types";

interface CompareProps {
  initialSource?: string;
  initialTarget?: string;
}

export function Compare({ initialSource, initialTarget }: CompareProps) {
  const [snapshots, setSnapshots] = useState<SchemaSnapshot[]>([]);
  const [sourceId, setSourceId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [compareError, setCompareError] = useState<string | null>(null);

  async function runCompare(source: string, target: string, active = true) {
    if (!source || !target) {
      if (active) setCompareError("Select two snapshots to compare.");
      return;
    }
    if (source === target) {
      if (active) {
        setResult(null);
        setCompareError("Choose two different snapshots.");
      }
      return;
    }
    setComparing(true);
    setCompareError(null);
    try {
      const data = await api.compare(source, target);
      if (active) setResult(data);
    } catch (cause) {
      if (active) {
        setResult(null);
        setCompareError(errorMessage(cause));
      }
    } finally {
      if (active) setComparing(false);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    api.listSnapshots()
      .then(async (list) => {
        if (!active) return;
        setSnapshots(list.items);
        const ids = list.items.map((snapshot) => snapshot.id);
        const source = initialSource && ids.includes(initialSource)
          ? initialSource
          : ids[0] ?? "";
        const target = initialTarget && ids.includes(initialTarget)
          ? initialTarget
          : ids.find((id) => id !== source) ?? "";
        setSourceId(source);
        setTargetId(target);
        if (source && target) await runCompare(source, target, active);
      })
      .catch((cause: unknown) => { if (active) setLoadError(errorMessage(cause)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [initialSource, initialTarget]);

  return (
    <>
      <PageHeader
        eyebrow="Comparison"
        title="Compare snapshots"
        description="Detect added, removed and modified entities and fields between two saved versions."
        actions={<a className="button secondary" href="#/">Back to dashboard</a>}
      />

      {loadError && <ErrorBanner message={loadError} />}

      {loading ? (
        <LoadingState label="Loading snapshots…" />
      ) : snapshots.length === 0 ? (
        <EmptyState
          title="Nothing to compare"
          description="Save at least two schema snapshots first. You can load demo snapshots from the dashboard."
          action={<a className="button primary" href="#/">Go to dashboard</a>}
        />
      ) : (
        <>
          <section className="panel compare-controls">
            <label className="select-field">
              <span>From (source)</span>
              <select value={sourceId} onChange={(event) => setSourceId(event.target.value)}>
                <option value="">Select snapshot…</option>
                {snapshots.map((snapshot) => <option key={snapshot.id} value={snapshot.id}>{snapshot.name}</option>)}
              </select>
            </label>
            <span className="compare-arrow">→</span>
            <label className="select-field">
              <span>To (target)</span>
              <select value={targetId} onChange={(event) => setTargetId(event.target.value)}>
                <option value="">Select snapshot…</option>
                {snapshots.map((snapshot) => <option key={snapshot.id} value={snapshot.id}>{snapshot.name}</option>)}
              </select>
            </label>
            <button
              className="button primary"
              onClick={() => void runCompare(sourceId, targetId)}
              disabled={comparing || !sourceId || !targetId}
            >
              {comparing ? "Comparing…" : "Compare"}
            </button>
          </section>

          {compareError && <ErrorBanner message={compareError} onDismiss={() => setCompareError(null)} />}

          {result && (
            <>
              <div className="compare-summary-line">
                <Badge tone={result.dialect}>{result.dialect}</Badge>
                <span>{result.source.name}</span>
                <span className="compare-arrow">→</span>
                <span>{result.target.name}</span>
              </div>

              <section className="stats-grid" aria-label="Comparison summary">
                <StatCard label="Added entities" value={result.summary.addedEntities} />
                <StatCard label="Removed entities" value={result.summary.removedEntities} />
                <StatCard label="Modified entities" value={result.summary.modifiedEntities} />
                <StatCard label="Added fields" value={result.summary.addedFields} />
                <StatCard label="Removed fields" value={result.summary.removedFields} />
                <StatCard label="Modified properties" value={result.summary.modifiedFields} />
              </section>

              {result.summary.addedEntities + result.summary.removedEntities + result.summary.modifiedEntities === 0 ? (
                <EmptyState
                  title="No differences detected"
                  description="These snapshots describe the same tables, collections and fields."
                />
              ) : (
                <div className="diff-sections">
                  <DiffSection
                    title="Added"
                    tone="added"
                    description="Present in the target snapshot only"
                    empty="No entities were added."
                  >
                    {result.added.map((entity) => (
                      <div className="diff-entity" key={entity.name}>
                        <div className="diff-entity-title">
                          <Badge tone="added">+</Badge>
                          <strong>{entity.name}</strong>
                          <Badge>{entity.kind}</Badge>
                          <span className="muted">{entity.fieldCount} fields</span>
                        </div>
                      </div>
                    ))}
                  </DiffSection>

                  <DiffSection
                    title="Removed"
                    tone="removed"
                    description="Present in the source snapshot only"
                    empty="No entities were removed."
                  >
                    {result.removed.map((entity) => (
                      <div className="diff-entity" key={entity.name}>
                        <div className="diff-entity-title">
                          <Badge tone="removed">−</Badge>
                          <strong>{entity.name}</strong>
                          <Badge>{entity.kind}</Badge>
                          <span className="muted">{entity.fieldCount} fields</span>
                        </div>
                      </div>
                    ))}
                  </DiffSection>

                  <DiffSection
                    title="Modified"
                    tone="modified"
                    description="Existing entities whose fields or properties changed"
                    empty="No existing entities were modified."
                  >
                    {result.modified.map((entity) => (
                      <article className="diff-entity" key={entity.name}>
                        <div className="diff-entity-title">
                          <Badge tone="modified">~</Badge>
                          <strong>{entity.name}</strong>
                          <Badge>{entity.kind}</Badge>
                        </div>

                        {entity.modifiedFields.length > 0 && (
                          <div className="table-scroll">
                            <table className="data-table compact diff-table">
                              <thead>
                                <tr><th>Field</th><th>Property</th><th>Before</th><th>After</th></tr>
                              </thead>
                              <tbody>
                                {entity.modifiedFields.map((change, index) => (
                                  <tr key={`${change.field}-${change.property}-${index}`}>
                                    <td><code>{change.field}</code></td>
                                    <td><span className="chip">{change.property}</span></td>
                                    <td className="value-before">{formatValue(change.before)}</td>
                                    <td className="value-after">{formatValue(change.after)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {entity.addedFields.length > 0 && (
                          <div className="field-change">
                            <span className="field-change-label">Added fields</span>
                            {entity.addedFields.map((field) => <span className="chip chip-added" key={field}>+ {field}</span>)}
                          </div>
                        )}

                        {entity.removedFields.length > 0 && (
                          <div className="field-change">
                            <span className="field-change-label">Removed fields</span>
                            {entity.removedFields.map((field) => <span className="chip chip-removed" key={field}>− {field}</span>)}
                          </div>
                        )}
                      </article>
                    ))}
                  </DiffSection>
                </div>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}

function DiffSection({
  title,
  tone,
  description,
  empty,
  children,
}: {
  title: string;
  tone: "added" | "removed" | "modified";
  description: string;
  empty: string;
  children: ReactNode;
}) {
  const items = Array.isArray(children) ? children : [children];
  const isEmpty = items.length === 0 || (items.length === 1 && items[0] === null);
  return (
    <section className={`panel diff-panel diff-${tone}`}>
      <div className="panel-header">
        <div>
          <h2>{title} <span className="count-pill">{isEmpty ? 0 : items.length}</span></h2>
          <p className="panel-subtitle">{description}</p>
        </div>
      </div>
      {isEmpty ? <p className="diff-empty">{empty}</p> : <div className="diff-list">{children}</div>}
    </section>
  );
}
