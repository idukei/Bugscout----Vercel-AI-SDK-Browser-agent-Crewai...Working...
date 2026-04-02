import { severityColor, severityBg } from "@/lib/utils";

interface BadgeProps {
  label: string;
  severity?: string;
  variant?: "default" | "outline" | "severity";
}

export function Badge({ label, severity, variant = "default" }: BadgeProps) {
  const baseStyle: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    padding: "2px 8px",
    borderRadius: "var(--radius-full)",
    fontSize: "var(--text-xs)",
    fontWeight: 500,
    whiteSpace: "nowrap" as const,
  };

  if (variant === "severity" && severity) {
    return (
      <span style={{
        ...baseStyle,
        color: severityColor(severity),
        background: severityBg(severity),
        border: `1px solid ${severityColor(severity)}40`,
      }}>
        {label}
      </span>
    );
  }

  return (
    <span style={{
      ...baseStyle,
      color: "var(--color-text-muted)",
      background: "var(--color-surface-offset)",
      border: "1px solid var(--color-border)",
    }}>
      {label}
    </span>
  );
}
