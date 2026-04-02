"use client";
import { useRef } from "react";
import { Spinner } from "@/components/ui/Spinner";

interface Props {
  input: string;
  isLoading: boolean;
  onInputChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  onStop?: () => void;
}

const SUGGESTIONS = [
  "Analyze https://example.com and look for XSS vulnerabilities",
  "Check https://testsite.com for SQL injection in all forms",
  "Full security assessment of https://target.com — all vulnerability classes",
];

export function ChatInput({ input, isLoading, onInputChange, onSubmit, onStop }: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading && input.trim()) onSubmit(e as unknown as React.FormEvent);
    }
  };

  return (
    <div style={{
      borderTop: "1px solid var(--color-border)",
      background: "var(--color-surface)",
      padding: "var(--space-4) var(--space-6)",
      flexShrink: 0,
    }}>
      {!input && !isLoading && (
        <div style={{ display: "flex", gap: "var(--space-2)", marginBottom: "var(--space-3)", flexWrap: "wrap" }}>
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => {
                const syntheticEvent = { target: { value: s } } as React.ChangeEvent<HTMLTextAreaElement>;
                onInputChange(syntheticEvent);
                textareaRef.current?.focus();
              }}
              style={{
                fontSize: "var(--text-xs)", color: "var(--color-text-muted)",
                background: "var(--color-surface-2)", border: "1px solid var(--color-border)",
                borderRadius: "var(--radius-full)", padding: "var(--space-1) var(--space-3)",
                cursor: "pointer", whiteSpace: "nowrap",
                transition: "all var(--transition-interactive)",
              }}
            >
              {s.length > 45 ? s.slice(0, 45) + "…" : s}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={onSubmit} style={{ display: "flex", gap: "var(--space-3)", alignItems: "flex-end" }}>
        <textarea
          ref={textareaRef}
          value={input}
          onChange={onInputChange}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
          rows={1}
          placeholder="Describe the target and what to find… (Enter to send, Shift+Enter for newline)"
          style={{
            flex: 1, padding: "var(--space-3) var(--space-4)",
            background: "var(--color-bg)", border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-lg)", fontSize: "var(--text-sm)",
            color: "var(--color-text)", outline: "none", resize: "none",
            maxHeight: 120, lineHeight: 1.5, overflowY: "auto",
            transition: "border-color var(--transition-interactive)",
            opacity: isLoading ? 0.6 : 1,
          }}
          onFocus={(e) => (e.target.style.borderColor = "var(--color-primary)")}
          onBlur={(e) => (e.target.style.borderColor = "var(--color-border)")}
          onInput={(e) => {
            const t = e.currentTarget;
            t.style.height = "auto";
            t.style.height = Math.min(t.scrollHeight, 120) + "px";
          }}
        />
        {isLoading ? (
          <button
            type="button"
            onClick={onStop}
            style={{
              padding: "var(--space-3)", borderRadius: "var(--radius-lg)",
              background: "var(--color-error-highlight)", border: "1px solid var(--color-error)",
              color: "var(--color-error)", cursor: "pointer", flexShrink: 0,
              display: "flex", alignItems: "center", gap: "var(--space-2)",
              fontSize: "var(--text-sm)",
            }}
          >
            <Spinner size={14} color="var(--color-error)" /> Stop
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            style={{
              padding: "var(--space-3) var(--space-5)",
              borderRadius: "var(--radius-lg)",
              background: input.trim() ? "var(--color-primary)" : "var(--color-surface-offset)",
              border: "none",
              color: input.trim() ? "#fff" : "var(--color-text-faint)",
              cursor: input.trim() ? "pointer" : "not-allowed",
              fontSize: "var(--text-sm)", fontWeight: 600, flexShrink: 0,
              transition: "all var(--transition-interactive)",
            }}
          >
            Send
          </button>
        )}
      </form>
    </div>
  );
}
