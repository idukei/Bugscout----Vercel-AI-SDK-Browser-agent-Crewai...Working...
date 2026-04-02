import type { ToolInvocation } from "ai";
import { Spinner } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/Badge";
import { cardStyle } from "./ToolInvocationCard";
import { extractDomain } from "@/lib/utils";

interface Props { invocation: ToolInvocation; }

export function ReconCard({ invocation }: Props) {
  const isRunning = invocation.state === "call" || invocation.state === "partial-call";
  const args = invocation.args as { target_url?: string };
  const result = invocation.state === "result" ? (invocation as { result?: Record<string,unknown> }).result as Record<string, unknown> : null;

  return (
    <div style={{ ...cardStyle, borderColor: isRunning ? "var(--color-primary)" : "var(--color-border)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)", marginBottom: "var(--space-3)" }}>
        <span style={{ fontSize: 18 }}>🔍</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "var(--text-sm)", fontWeight: 600, color: "var(--color-text)" }}>
            Reconnaissance & Intelligence
          </div>
          <div style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
            {args?.target_url ? extractDomain(args.target_url) : "Target"}
          </div>
        </div>
        {isRunning
          ? <Spinner size={16} color="var(--color-primary)" />
          : <span style={{ color: "var(--color-success)", fontSize: 16 }}>✓</span>
        }
      </div>

      {isRunning ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
          {["Surface mapping", "Technology fingerprinting", "API endpoint discovery", "OSINT subdomains", "CVE lookup"].map((task) => (
            <div key={task} style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
              <Spinner size={10} color="var(--color-text-muted)" />
              <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>{task}</span>
            </div>
          ))}
        </div>
      ) : result && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
          {result.session_id && <Badge label={`Session: ${String(result.session_id).slice(0, 8)}…`} />}
          <Badge label={`Status: ${result.status ?? "launched"}`} />
          {result.error && <Badge label={`Error: ${result.error}`} />}
        </div>
      )}
    </div>
  );
}
