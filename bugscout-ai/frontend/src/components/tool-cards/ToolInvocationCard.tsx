import type { ToolInvocation } from "ai";
import { ReconCard } from "./ReconCard";
import { ExploitCard } from "./ExploitCard";
import { IntelligenceCard } from "./IntelligenceCard";
import { ReportCard } from "./ReportCard";

interface Props {
  invocation: ToolInvocation;
}

export function ToolInvocationCard({ invocation }: Props) {
  const { toolName } = invocation;
  if (toolName === "launchRecon") return <ReconCard invocation={invocation} />;
  if (toolName === "launchIntelligence") return <IntelligenceCard invocation={invocation} />;
  if (toolName === "launchExploit") return <ExploitCard invocation={invocation} />;
  if (toolName === "getReport") return <ReportCard invocation={invocation} />;
  return (
    <div style={cardStyle}>
      <span style={{ color: "var(--color-text-muted)", fontSize: "var(--text-sm)" }}>
        Tool: {toolName}
      </span>
    </div>
  );
}

export const cardStyle: React.CSSProperties = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius-lg)",
  padding: "var(--space-4)",
  marginTop: "var(--space-2)",
  marginBottom: "var(--space-2)",
};
