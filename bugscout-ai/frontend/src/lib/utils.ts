export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
}

export function severityColor(severity: string): string {
  const map: Record<string, string> = {
    Critical: "var(--color-critical)",
    High: "var(--color-error)",
    Medium: "var(--color-warning)",
    Low: "var(--color-success)",
    Informational: "var(--color-text-muted)",
  };
  return map[severity] ?? "var(--color-text-muted)";
}

export function severityBg(severity: string): string {
  const map: Record<string, string> = {
    Critical: "var(--color-critical-highlight)",
    High: "var(--color-error-highlight)",
    Medium: "var(--color-warning-highlight)",
    Low: "var(--color-success-highlight)",
    Informational: "var(--color-surface-offset)",
  };
  return map[severity] ?? "var(--color-surface-offset)";
}

export function extractDomain(url: string): string {
  try { return new URL(url).hostname; } catch { return url; }
}
