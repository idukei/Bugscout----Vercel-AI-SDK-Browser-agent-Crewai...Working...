"use client";
import type { Message } from "ai";
import { ToolInvocationCard } from "@/components/tool-cards/ToolInvocationCard";

interface Props { messages: Message[]; isLoading: boolean; }

export function MessageList({ messages, isLoading }: Props) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)", padding: "var(--space-4) var(--space-6)" }}>
      {messages.length === 0 && (
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", minHeight: 300, gap: "var(--space-4)",
          color: "var(--color-text-faint)", textAlign: "center",
        }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
          <div>
            <p style={{ fontSize: "var(--text-base)", marginBottom: "var(--space-2)", color: "var(--color-text-muted)" }}>
              BugScout AI is ready
            </p>
            <p style={{ fontSize: "var(--text-sm)", maxWidth: "40ch" }}>
              Describe the target and what you want to find.<br />
              <em>e.g. "Analyze https://example.com, look for XSS and SQLi"</em>
            </p>
          </div>
        </div>
      )}

      {messages.map((message) => (
        <div key={message.id}>
          {message.role === "user" ? (
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <div style={{
                background: "var(--color-primary)", color: "#fff",
                borderRadius: "var(--radius-lg)", padding: "var(--space-3) var(--space-4)",
                maxWidth: "75%", fontSize: "var(--text-sm)", lineHeight: 1.6,
                whiteSpace: "pre-wrap", wordBreak: "break-word",
              }}>
                {message.content}
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
              {message.content && (
                <div style={{
                  background: "var(--color-surface)", border: "1px solid var(--color-border)",
                  borderRadius: "var(--radius-lg)", padding: "var(--space-3) var(--space-4)",
                  maxWidth: "90%", fontSize: "var(--text-sm)", lineHeight: 1.8,
                  whiteSpace: "pre-wrap", wordBreak: "break-word", color: "var(--color-text)",
                }}>
                  {message.content}
                </div>
              )}
              {message.toolInvocations?.map((inv) => (
                <div key={inv.toolCallId} style={{ maxWidth: "90%" }}>
                  <ToolInvocationCard invocation={inv} />
                </div>
              ))}
            </div>
          )}
        </div>
      ))}

      {isLoading && (
        <div style={{ display: "flex", gap: "var(--space-2)", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 4 }}>
            {[0, 1, 2].map((i) => (
              <span key={i} style={{
                width: 6, height: 6, borderRadius: "50%",
                background: "var(--color-text-muted)",
                animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
              }} />
            ))}
          </div>
          <style>{`@keyframes pulse { 0%,80%,100%{opacity:0.2} 40%{opacity:1} }`}</style>
          <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text-faint)" }}>BugScout AI is working…</span>
        </div>
      )}
    </div>
  );
}
