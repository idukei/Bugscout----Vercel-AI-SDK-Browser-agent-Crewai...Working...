"use client";
import { useState } from "react";
import type { ToolInvocation } from "ai";
import { Spinner } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/Badge";
import { cardStyle } from "./ToolInvocationCard";
import { severityColor } from "@/lib/utils";

interface Vulnerability {
  title: string;
  severity: string;
  vuln_type: string;
  url: string;
  parameter?: string;
  payload?: string;
  business_impact?: string;
  remediation?: string;
  cvss_score?: number;
}

interface ReportData {
  status?: string;
  report?: {
    executive_summary?: string;
    global_risk_rating?: string;
    findings?: Vulnerability[];
    top_recommendations?: string[];
    attack_surface?: { technologies?: string[]; endpoints_count?: number; forms_count?: number };
  };
}

interface Props { invocation: ToolInvocation; }

export function ReportCard({ invocation }: Props) {
  const [expanded, setExpanded] = useState(false);
  const isRunning = invocation.state === "call" || invocation.state === "partial-call";
  const result = invocation.state === "result"
    ? (invocation as { result?: ReportData }).result as ReportData
    : null;

  const report = result?.report;
  const findings = report?.findings ?? [];
  const rating = report?.global_risk_rating ?? "Unknown";

  const ratingColor = severityColor(rating);

  return (
    <div style={{ ...cardStyle, borderColor: isRunning ? "var(--color-primary)" : ratingColor + "60" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)", marginBottom: "var(--space-3)" }}>
        <span style={{ fontSize: 18 }}>📋</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>Security Assessment Report</div>
          {!isRunning && rating !== "Unknown" && (
            <div style={{ fontSize: "var(--text-xs)", color: ratingColor, fontWeight: 600 }}>
              Global Risk: {rating}
            </div>
          )}
        </div>
        {isRunning
          ? <Spinner size={16} color="var(--color-primary)" />
          : <span style={{ color: "var(--color-success)" }}>✓</span>
        }
      </div>

      {isRunning && (
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
          <Spinner size={10} color="var(--color-text-muted)" />
          <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
            Consolidating findings and generating report…
          </span>
        </div>
      )}

      {!isRunning && result?.status === "running" && (
        <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
          Mission still in progress — check back shortly.
        </span>
      )}

      {!isRunning && report && (
        <div>
          {report.executive_summary && (
            <p style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)", marginBottom: "var(--space-3)", lineHeight: 1.6 }}>
              {report.executive_summary.slice(0, 300)}{report.executive_summary.length > 300 ? "…" : ""}
            </p>
          )}

          <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap", marginBottom: "var(--space-3)" }}>
            {(["Critical", "High", "Medium", "Low"] as const).map((sev) => {
              const count = findings.filter((f) => f.severity === sev).length;
              if (!count) return null;
              return <Badge key={sev} label={`${count} ${sev}`} severity={sev} variant="severity" />;
            })}
          </div>

          {findings.length > 0 && (
            <>
              <button
                onClick={() => setExpanded(!expanded)}
                style={{
                  fontSize: "var(--text-xs)",
                  color: "var(--color-primary)",
                  cursor: "pointer",
                  background: "none",
                  border: "none",
                  padding: 0,
                  marginBottom: "var(--space-3)",
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--space-1)",
                }}
              >
                {expanded ? "▲" : "▼"} {expanded ? "Hide" : "Show"} {findings.length} findings
              </button>

              {expanded && (
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
                  {findings.map((vuln, i) => (
                    <div
                      key={i}
                      style={{
                        background: "var(--color-surface-2)",
                        border: `1px solid ${severityColor(vuln.severity)}40`,
                        borderRadius: "var(--radius-md)",
                        padding: "var(--space-3)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-2)", marginBottom: "var(--space-2)" }}>
                        <Badge label={vuln.severity} severity={vuln.severity} variant="severity" />
                        <span style={{ fontSize: "var(--text-sm)", fontWeight: 600, flex: 1 }}>{vuln.title}</span>
                      </div>
                      <div style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)", marginBottom: "var(--space-1)" }}>
                        <code style={{ background: "var(--color-surface-offset)", padding: "1px 5px", borderRadius: "var(--radius-sm)" }}>
                          {vuln.url}
                        </code>
                        {vuln.parameter && <> · <code style={{ background: "var(--color-surface-offset)", padding: "1px 5px", borderRadius: "var(--radius-sm)" }}>{vuln.parameter}</code></>}
                      </div>
                      {vuln.payload && (
                        <pre style={{
                          fontSize: "var(--text-xs)", background: "var(--color-bg)",
                          border: "1px solid var(--color-border)", borderRadius: "var(--radius-sm)",
                          padding: "var(--space-2)", overflowX: "auto", marginTop: "var(--space-2)",
                          color: "var(--color-error)", maxHeight: 60,
                        }}>
                          {vuln.payload}
                        </pre>
                      )}
                      {vuln.remediation && (
                        <p style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)", marginTop: "var(--space-2)" }}>
                          🛡️ {vuln.remediation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {report.top_recommendations && report.top_recommendations.length > 0 && (
            <div style={{ marginTop: "var(--space-3)" }}>
              <div style={{ fontSize: "var(--text-xs)", fontWeight: 600, color: "var(--color-text-muted)", marginBottom: "var(--space-2)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Top Recommendations
              </div>
              <ol style={{ paddingLeft: "var(--space-4)", display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
                {report.top_recommendations.slice(0, 5).map((rec, i) => (
                  <li key={i} style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>{rec}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
