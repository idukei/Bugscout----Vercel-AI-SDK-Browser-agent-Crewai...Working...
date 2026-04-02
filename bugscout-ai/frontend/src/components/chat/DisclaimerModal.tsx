"use client";
import { useState } from "react";

interface Props {
  targetUrl: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DisclaimerModal({ targetUrl, onConfirm, onCancel }: Props) {
  const [input, setInput] = useState("");
  const confirmed = input.trim().toUpperCase() === "AUTHORIZED";

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 100,
      background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: "var(--space-4)",
    }}>
      <div style={{
        background: "var(--color-surface)", border: "1px solid var(--color-error)",
        borderRadius: "var(--radius-xl)", padding: "var(--space-8)",
        maxWidth: 560, width: "100%", boxShadow: "var(--shadow-lg)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)", marginBottom: "var(--space-6)" }}>
          <span style={{ fontSize: 28 }}>⚠️</span>
          <div>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: "var(--text-lg)", fontWeight: 700, marginBottom: 4 }}>
              Authorization Required
            </h2>
            <p style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
              BugScout AI Legal Disclaimer
            </p>
          </div>
        </div>

        <div style={{
          background: "var(--color-bg)", border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-md)", padding: "var(--space-4)",
          marginBottom: "var(--space-6)", fontSize: "var(--text-xs)",
          color: "var(--color-text-muted)", lineHeight: 1.8,
        }}>
          <p style={{ marginBottom: "var(--space-3)" }}>
            By proceeding, you confirm under penalty of law that you have <strong style={{ color: "var(--color-text)" }}>explicit legal authorization</strong> to perform security testing on:
          </p>
          <code style={{
            display: "block", background: "var(--color-surface-offset)",
            padding: "var(--space-2) var(--space-3)", borderRadius: "var(--radius-sm)",
            color: "var(--color-primary)", marginBottom: "var(--space-3)", wordBreak: "break-all",
          }}>
            {targetUrl}
          </code>
          <p style={{ marginBottom: "var(--space-2)" }}>Unauthorized access is a criminal offense:</p>
          <ul style={{ paddingLeft: "var(--space-4)", display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
            <li>🇪🇸 Spain: Art. 197 bis/ter Código Penal — up to 5 years</li>
            <li>🇪🇺 EU: NIS2 Directive — criminal liability</li>
            <li>🇺🇸 USA: CFAA — up to 10 years per offense</li>
            <li>🇬🇧 UK: Computer Misuse Act 1990 — up to 10 years</li>
          </ul>
        </div>

        <div style={{ marginBottom: "var(--space-4)" }}>
          <label style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)", display: "block", marginBottom: "var(--space-2)" }}>
            Type <strong style={{ color: "var(--color-text)" }}>AUTHORIZED</strong> to confirm you have legal permission:
          </label>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && confirmed && onConfirm()}
            autoFocus
            spellCheck={false}
            style={{
              width: "100%", padding: "var(--space-3)", fontSize: "var(--text-base)",
              background: "var(--color-bg)", border: `1px solid ${confirmed ? "var(--color-success)" : "var(--color-border)"}`,
              borderRadius: "var(--radius-md)", color: "var(--color-text)",
              outline: "none", fontFamily: "monospace", letterSpacing: "0.1em",
              transition: "border-color var(--transition-interactive)",
            }}
            placeholder="Type AUTHORIZED…"
          />
        </div>

        <div style={{ display: "flex", gap: "var(--space-3)" }}>
          <button
            onClick={onCancel}
            style={{
              flex: 1, padding: "var(--space-3)", borderRadius: "var(--radius-md)",
              border: "1px solid var(--color-border)", fontSize: "var(--text-sm)",
              color: "var(--color-text-muted)", cursor: "pointer",
              background: "var(--color-surface-2)",
              transition: "background var(--transition-interactive)",
            }}
          >
            Cancel
          </button>
          <button
            onClick={confirmed ? onConfirm : undefined}
            disabled={!confirmed}
            style={{
              flex: 1, padding: "var(--space-3)", borderRadius: "var(--radius-md)",
              border: "none", fontSize: "var(--text-sm)", fontWeight: 600,
              cursor: confirmed ? "pointer" : "not-allowed",
              background: confirmed ? "var(--color-success)" : "var(--color-surface-offset)",
              color: confirmed ? "#fff" : "var(--color-text-faint)",
              transition: "all var(--transition-interactive)",
            }}
          >
            Confirm & Proceed
          </button>
        </div>
      </div>
    </div>
  );
}
