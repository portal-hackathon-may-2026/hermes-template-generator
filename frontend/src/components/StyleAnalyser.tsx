import { useState } from "react";
import { ActionButton } from "@canonical/react-components";

interface Criterion {
  id: string;
  label: string;
  description: string;
}

const CRITERIA: Criterion[] = [
  {
    id: "structure-brand",
    label: "Structure & brand",
    description:
      "Canonical brand colours, Ubuntu font, CTA button style, heading hierarchy, alt text, colour contrast, layout, inline CSS",
  },
  {
    id: "tone",
    label: "Tone",
    description: "Friendly but professional, clear and precise, second-person, no jargon",
  },
  {
    id: "spam",
    label: "Spam filter",
    description:
      "Avoid spam-trigger phrases (e.g. 'limited time', 'act now'), excessive caps or punctuation, deceptive links, hidden text",
  },
];

type Status = "pass" | "warn" | "fail";

interface CriterionResult {
  criterion: string;
  status: Status;
  notes: string;
}

interface Report {
  results: CriterionResult[];
  summary: string;
}

interface Props {
  template: string;
  onTemplateChange: (next: string) => void;
}

const STATUS_CONFIG: Record<Status, { label: string; color: string; icon: string }> = {
  pass: { label: "Pass", color: "#0e8420", icon: "✓" },
  warn: { label: "Warn", color: "#f99b11", icon: "⚠" },
  fail: { label: "Fail", color: "#c7162b", icon: "✕" },
};

export function StyleAnalyser({ template, onTemplateChange }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set(CRITERIA.map((c) => c.id)));
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fixingCriterion, setFixingCriterion] = useState<string | null>(null);
  const [lastFix, setLastFix] = useState<string | null>(null);

  const handleApplyFix = async (result: CriterionResult) => {
    setFixingCriterion(result.criterion);
    setError(null);
    setLastFix(null);
    try {
      const res = await fetch("/api/templates/fix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template,
          criterion: result.criterion,
          notes: result.notes,
        }),
      });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      const data = (await res.json()) as { template: string; changes: string };
      onTemplateChange(data.template);
      setLastFix(`Fixed "${result.criterion}": ${data.changes}`);
      setReport(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setFixingCriterion(null);
    }
  };

  const toggleCriterion = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleAnalyse = async () => {
    if (!template.trim()) return;
    const activeCriteria = CRITERIA.filter((c) => selected.has(c.id)).map((c) => c.label);
    if (activeCriteria.length === 0) return;

    setLoading(true);
    setError(null);
    setReport(null);
    setLastFix(null);

    try {
      const res = await fetch("/api/templates/analyse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template, criteria: activeCriteria }),
      });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      setReport((await res.json()) as Report);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const allSelected = selected.size === CRITERIA.length;
  const toggleAll = () =>
    setSelected(allSelected ? new Set() : new Set(CRITERIA.map((c) => c.id)));

  return (
    <div>
      <p style={{ color: "#666", fontSize: "0.875rem", marginBottom: "1rem" }}>
        Select the qualities to test, then run the analyser to get a report on the current template.
      </p>

      {/* Criteria checkboxes */}
      <div style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
          <p className="p-muted-heading" style={{ margin: 0 }}>Criteria</p>
          <button
            type="button"
            className="p-button--link"
            style={{ fontSize: "0.8125rem" }}
            onClick={toggleAll}
          >
            {allSelected ? "Deselect all" : "Select all"}
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {CRITERIA.map((c) => (
            <div
              key={c.id}
              role="checkbox"
              aria-checked={selected.has(c.id)}
              tabIndex={0}
              onClick={() => toggleCriterion(c.id)}
              onKeyDown={(e) => (e.key === " " || e.key === "Enter") && toggleCriterion(c.id)}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "0.5rem",
                padding: "0.5rem 0.625rem",
                border: `1px solid ${selected.has(c.id) ? "#E95420" : "#d9d9d9"}`,
                borderRadius: "2px",
                cursor: "pointer",
                background: selected.has(c.id) ? "#fff5f2" : "#fff",
                transition: "border-color 0.15s, background 0.15s",
                userSelect: "none",
              }}
            >
              <span>
                <span style={{ display: "block", fontWeight: 500, fontSize: "0.8125rem" }}>{c.label}</span>
                <span style={{ display: "block", color: "#666", fontSize: "0.75rem", lineHeight: 1.3 }}>{c.description}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      <ActionButton
        appearance="positive"
        onClick={handleAnalyse}
        loading={loading}
        disabled={!template.trim() || selected.size === 0}
      >
        {`Analyse template (${selected.size} criteria)`}
      </ActionButton>

      {!template.trim() && (
        <p style={{ color: "#888", fontSize: "0.8125rem", marginTop: "0.5rem" }}>
          Write or generate a template first.
        </p>
      )}

      {error && (
        <p className="p-form-validation__message" role="alert" style={{ marginTop: "1rem" }}>
          {error}
        </p>
      )}

      {lastFix && (
        <div
          role="status"
          style={{
            marginTop: "1rem",
            padding: "0.625rem 0.75rem",
            background: "#f0f8f0",
            border: "1px solid #0e8420",
            borderRadius: "2px",
            fontSize: "0.8125rem",
            color: "#0e6018",
          }}
        >
          {lastFix} <em>Re-run the analyser to re-check.</em>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && !report && (
        <div style={{ marginTop: "1.5rem" }} aria-busy="true" aria-live="polite">
          <p className="p-muted-heading">Report</p>
          <div className="analyser-skeleton-summary" />
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {[...Array(Math.max(1, selected.size))].map((_, i) => (
              <div key={i} className="analyser-skeleton-row">
                <div className="analyser-skeleton-dot" />
                <div style={{ flex: 1 }}>
                  <div className="analyser-skeleton-line analyser-skeleton-line--title" />
                  <div className="analyser-skeleton-line analyser-skeleton-line--text" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Report */}
      {report && (
        <div style={{ marginTop: "1.5rem" }}>
          <p className="p-muted-heading">Report</p>

          {/* Summary */}
          <div style={{
            padding: "0.75rem 1rem",
            background: "#f5f5f5",
            borderLeft: "4px solid #E95420",
            marginBottom: "1rem",
            fontSize: "0.875rem",
            lineHeight: 1.5,
          }}>
            {report.summary}
          </div>

          {/* Results */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {report.results.map((r) => {
              const cfg = STATUS_CONFIG[r.status] ?? STATUS_CONFIG.warn;
              return (
                <div
                  key={r.criterion}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "auto 1fr",
                    gap: "0.75rem",
                    padding: "0.625rem 0.75rem",
                    border: "1px solid #e5e5e5",
                    borderLeft: `4px solid ${cfg.color}`,
                    borderRadius: "2px",
                    background: "#fff",
                  }}
                >
                  <div style={{ textAlign: "center", paddingTop: "1px" }}>
                    <span style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "20px",
                      height: "20px",
                      borderRadius: "50%",
                      background: cfg.color,
                      color: "#fff",
                      fontSize: "11px",
                      fontWeight: 700,
                      flexShrink: 0,
                    }}>
                      {cfg.icon}
                    </span>
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem", marginBottom: "0.125rem" }}>
                      <span style={{ fontWeight: 500, fontSize: "0.875rem" }}>{r.criterion}</span>
                      <span style={{ fontSize: "0.75rem", color: cfg.color, fontWeight: 500 }}>{cfg.label}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: "0.8125rem", color: "#555", lineHeight: 1.4 }}>{r.notes}</p>
                    {r.status !== "pass" && (
                      <div style={{ marginTop: "0.5rem" }}>
                        <ActionButton
                          appearance="positive"
                          dense
                          loading={fixingCriterion === r.criterion}
                          disabled={fixingCriterion !== null && fixingCriterion !== r.criterion}
                          onClick={() => handleApplyFix(r)}
                        >
                          Apply fix
                        </ActionButton>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
