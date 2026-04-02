"use client";
import { useStatusStream } from "@/lib/hooks/useStatusStream";
import { Spinner } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/Badge";
import { severityColor } from "@/lib/utils";

interface Props { sessionId: string | null; }

const CREW_LABELS: Record<string, string> = {
  initialization: "Initializing",
  recon: "Reconnaissance",
  intelligence: "Intelligence",
  exploit: "Exploitation",
  report: "Reporting",
  done: "Complete",
};

const PHASES = ["recon", "intelligence", "exploit", "report"] as const;

export function MissionStatusSidebar({ sessionId }: Props) {
  const { status } = useStatusStream(sessionId);

  const containerStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "var(--space-4)",
    padding: "var(--space-4)",
    background: "var(--color-surface)",
    borderRight: "1px solid var(--color-border)",
    height: "100%",
    overflowY: "auto",
  };

  if (!sessionId || !status) {
    return (
      <div style={containerStyle}>
        <div style={{ fontSize: "var(--text-xs)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--color-text-faint)" }}>
          Mission
        </div>
        <div style={{ color: "var(--color-text-faint)", fontSize: "var(--text-xs)" }}>
          No active mission
        </div>
      </div>
    );
  }

  const isRunning = status.status === "running";
  const isComplete = status.status === "completed";

  return (
    <div style={containerStyle}>
      <div style={{ fontSize: "var(--text-xs)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--color-text-faint)" }}>
        Mission
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
        {isRunning && <Spinner size={12} color="var(--color-primary)" />}
        {isComplete && <span style={{ color: "var(--color-success)", fontSize: 14 }}>✓</span>}
        {status.status === "error" && <span style={{ color: "var(--color-error)", fontSize: 14 }}>✕</span>}
        <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text)", fontWeight: 600 }}>
          {CREW_LABELS[status.current_crew] ?? status.current_crew}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
        {PHASES.map((phase) => {
          const isDone = (
            (phase === "recon" && status.recon_complete) ||
            (phase === "intelligence" && status.intelligence_complete) ||
            (phase === "exploit" && status.exploit_complete) ||
            (phase === "report" && isComplete)
          );
          const isActive = status.current_crew === phase;
          return (
            <div key={phase} style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
              <span style={{
                width: 6, height: 6, borderRadius: "50%", flexShrink: 0,
                background: isDone ? "var(--color-success)" : isActive ? "var(--color-primary)" : "var(--color-text-faint)",
              }} />
              <span style={{ fontSize: "var(--text-xs)", color: isDone ? "var(--color-text)" : isActive ? "var(--color-primary)" : "var(--color-text-faint)" }}>
                {CREW_LABELS[phase]}
              </span>
              {isActive && isRunning && <Spinner size={10} />}
            </div>
          );
        })}
      </div>

      <div style={{ borderTop: "1px solid var(--color-divider)", paddingTop: "var(--space-3)", display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
        {[
          { label: "Vulnerabilities", value: status.vulnerabilities_count, color: status.vulnerabilities_count > 0 ? "var(--color-error)" : "var(--color-text)" },
          { label: "Technologies", value: status.technologies.length },
          { label: "Forms", value: status.forms_count },
          { label: "Endpoints", value: status.endpoints_count },
          { label: "Subdomains", value: status.subdomains_count },
          { label: "Exploit rounds", value: status.exploit_rounds },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>{label}</span>
            <span style={{ fontSize: "var(--text-xs)", fontWeight: 600, color: color ?? "var(--color-text)", fontVariantNumeric: "tabular-nums" }}>
              {value}
            </span>
          </div>
        ))}
      </div>

      {status.technologies.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-1)" }}>
          {status.technologies.slice(0, 8).map((tech) => (
            <Badge key={tech} label={tech} />
          ))}
        </div>
      )}

      {status.error && (
        <div style={{
          padding: "var(--space-2)",
          background: "var(--color-error-highlight)",
          border: "1px solid var(--color-error)",
          borderRadius: "var(--radius-sm)",
          fontSize: "var(--text-xs)",
          color: "var(--color-error)",
        }}>
          {status.error}
        </div>
      )}

      <div style={{ fontSize: "var(--text-xs)", color: "var(--color-text-faint)", fontFamily: "monospace", wordBreak: "break-all" }}>
        {sessionId.slice(0, 8)}…
      </div>
    </div>
  );
}
