"use client";
import { useBrowserStream } from "@/lib/hooks/useBrowserStream";
import { Spinner } from "@/components/ui/Spinner";
import { severityColor } from "@/lib/utils";

interface Props { sessionId: string | null; }

export function BrowserPreviewPanel({ sessionId }: Props) {
  const { events, connected } = useBrowserStream(sessionId);

  const containerStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    background: "var(--color-bg)",
    borderLeft: "1px solid var(--color-border)",
    overflow: "hidden",
  };

  const headerStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "var(--space-3) var(--space-4)",
    borderBottom: "1px solid var(--color-border)",
    background: "var(--color-surface)",
    flexShrink: 0,
  };

  if (!sessionId) {
    return (
      <div style={containerStyle}>
        <div style={headerStyle}>
          <span style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>Browser Preview</span>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "var(--space-4)", padding: "var(--space-8)", color: "var(--color-text-faint)" }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>
          <p style={{ fontSize: "var(--text-sm)", textAlign: "center", maxWidth: "20ch" }}>
            Start a mission to see live browser activity
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <span style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>Browser Preview</span>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
          <span style={{
            width: 8, height: 8, borderRadius: "50%",
            background: connected ? "var(--color-success)" : "var(--color-text-faint)",
            display: "inline-block",
          }} />
          <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
            {connected ? "Live" : "Connecting…"}
          </span>
        </div>
      </div>

      <div style={{
        flex: 1, overflowY: "auto", padding: "var(--space-3)",
        display: "flex", flexDirection: "column", gap: "var(--space-2)",
        fontFamily: "'SF Mono', 'Fira Code', monospace",
      }}>
        {!connected && events.length === 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", color: "var(--color-text-faint)", padding: "var(--space-4)" }}>
            <Spinner size={14} />
            <span style={{ fontSize: "var(--text-xs)" }}>Waiting for browser events…</span>
          </div>
        )}
        {events.map((evt, i) => (
          <BrowserEventRow key={i} event={evt} />
        ))}
      </div>
    </div>
  );
}

function BrowserEventRow({ event }: { event: import("@/lib/hooks/useBrowserStream").BrowserEvent }) {
  const { type, crew, status, detail, action, url, vulnerability } = event;

  if (type === "vulnerability_found" && vulnerability) {
    return (
      <div style={{
        padding: "var(--space-2) var(--space-3)",
        background: "var(--color-error-highlight)",
        border: "1px solid var(--color-error)",
        borderRadius: "var(--radius-sm)",
        fontSize: "var(--text-xs)",
      }}>
        <span style={{ color: severityColor(vulnerability.severity), fontWeight: 600 }}>
          [{vulnerability.severity}]
        </span>{" "}
        <span style={{ color: "var(--color-text)" }}>{vulnerability.title}</span>
      </div>
    );
  }

  if (type === "crew_status") {
    return (
      <div style={{ fontSize: "var(--text-xs)", color: "var(--color-primary)", display: "flex", gap: "var(--space-2)" }}>
        <span style={{ color: "var(--color-text-faint)" }}>▶</span>
        <span><strong>[{crew}]</strong> {status}{detail ? ` — ${detail}` : ""}</span>
      </div>
    );
  }

  if (type === "browser_action") {
    return (
      <div style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)", display: "flex", gap: "var(--space-2)" }}>
        <span style={{ color: "var(--color-text-faint)" }}>→</span>
        <span>
          <span style={{ color: "var(--color-warning)" }}>{action}</span>
          {url && <> <code style={{ opacity: 0.7 }}>{url.length > 60 ? url.slice(0, 60) + "…" : url}</code></>}
        </span>
      </div>
    );
  }

  return (
    <div style={{ fontSize: "var(--text-xs)", color: "var(--color-text-faint)" }}>
      {JSON.stringify(event).slice(0, 120)}
    </div>
  );
}
