import type { ToolInvocation } from "ai";
import { Spinner } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/Badge";
import { cardStyle } from "./ToolInvocationCard";

interface Props { invocation: ToolInvocation; }

export function IntelligenceCard({ invocation }: Props) {
  const isRunning = invocation.state === "call" || invocation.state === "partial-call";
  const result = invocation.state === "result" ? (invocation as { result?: Record<string,unknown> }).result as Record<string, unknown> : null;

  return (
    <div style={{ ...cardStyle, borderColor: isRunning ? "var(--color-warning)" : "var(--color-border)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)", marginBottom: "var(--space-3)" }}>
        <span style={{ fontSize: 18 }}>🕵️</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>OSINT Intelligence</div>
          <div style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
            Subdomains · CVEs · Wayback Machine
          </div>
        </div>
        {isRunning ? <Spinner size={16} color="var(--color-warning)" /> : <span style={{ color: "var(--color-success)" }}>✓</span>}
      </div>
      {isRunning
        ? <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap" }}>
            {["crt.sh lookup", "NVD CVE query", "Wayback Machine CDX"].map(t => (
              <div key={t} style={{ display: "flex", alignItems: "center", gap: "var(--space-1)" }}>
                <Spinner size={10} color="var(--color-text-muted)" />
                <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>{t}</span>
              </div>
            ))}
          </div>
        : result && <Badge label={`Status: ${result.status ?? "done"}`} />
      }
    </div>
  );
}
