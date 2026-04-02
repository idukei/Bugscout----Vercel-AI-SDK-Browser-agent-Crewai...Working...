"use client";
import { useRef, useState, useEffect, useCallback } from "react";
import { useChat } from "@ai-sdk/react";
import { Logo } from "@/components/ui/Logo";
import { MessageList } from "./MessageList";
import { ChatInput } from "./ChatInput";
import { DisclaimerModal } from "./DisclaimerModal";
import { MissionStatusSidebar } from "@/components/sidebar/MissionStatusSidebar";
import { BrowserPreviewPanel } from "@/components/browser-preview/BrowserPreviewPanel";

type ActivePanel = "chat" | "browser" | "status";

export default function ChatPage() {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [disclaimer, setDisclaimer] = useState<{ show: boolean; targetUrl: string; pendingMessage: string }>({
    show: false, targetUrl: "", pendingMessage: "",
  });
  const [activePanel, setActivePanel] = useState<ActivePanel>("chat");
  const [darkMode, setDarkMode] = useState(true);

  const { messages, input, handleInputChange, handleSubmit, isLoading, stop, setInput } = useChat({
    api: "/api/chat",
    maxSteps: 20,
    onToolCall: ({ toolCall }) => {
      const args = toolCall.args as Record<string, unknown>;
      if (args?.session_id) setSessionId(String(args.session_id));
    },
    onFinish: (message) => {
      message.toolInvocations?.forEach((inv) => {
        if (inv.state === "result") {
          const result = (inv as { result?: Record<string, unknown> }).result as Record<string, unknown>;
          if (result?.session_id) setSessionId(String(result.session_id));
        }
      });
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const extractTargetUrl = (msg: string): string => {
    const match = msg.match(/https?:\/\/[^\s,]+/);
    return match?.[0] ?? "";
  };

  const handleFormSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const targetUrl = extractTargetUrl(input);
    const looksLikeScan = targetUrl && /analiz|scan|check|recon|test|audit|busca|find|assess/i.test(input);
    if (looksLikeScan && !sessionId) {
      setDisclaimer({ show: true, targetUrl, pendingMessage: input });
      return;
    }
    handleSubmit(e);
  }, [input, sessionId, handleSubmit]);

  const handleDisclaimerConfirm = useCallback(() => {
    setDisclaimer((d) => ({ ...d, show: false }));
    const syntheticEvent = { preventDefault: () => {} } as React.FormEvent;
    handleSubmit(syntheticEvent);
  }, [handleSubmit]);

  const handleDisclaimerCancel = useCallback(() => {
    setDisclaimer({ show: false, targetUrl: "", pendingMessage: "" });
    setInput("");
  }, [setInput]);

  const navButtonStyle = (active: boolean): React.CSSProperties => ({
    padding: "var(--space-2) var(--space-4)",
    borderRadius: "var(--radius-md)",
    border: "none",
    background: active ? "var(--color-primary)" : "transparent",
    color: active ? "#fff" : "var(--color-text-muted)",
    fontSize: "var(--text-xs)",
    fontWeight: active ? 600 : 400,
    cursor: "pointer",
    transition: "all var(--transition-interactive)",
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100dvh", overflow: "hidden" }}>
      {/* Header */}
      <header style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 var(--space-6)", height: 52, flexShrink: 0,
        background: "var(--color-surface)", borderBottom: "1px solid var(--color-border)",
        zIndex: 10,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
          <Logo size={28} />
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "var(--text-base)" }}>
            BugScout <span style={{ color: "var(--color-primary)" }}>AI</span>
          </span>
          <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text-faint)", marginLeft: "var(--space-1)" }}>
            v1.1
          </span>
        </div>

        <nav style={{ display: "flex", gap: "var(--space-1)", alignItems: "center" }}>
          <button style={navButtonStyle(activePanel === "chat")} onClick={() => setActivePanel("chat")}>Chat</button>
          <button style={navButtonStyle(activePanel === "status")} onClick={() => setActivePanel("status")}>Mission</button>
          <button style={navButtonStyle(activePanel === "browser")} onClick={() => setActivePanel("browser")}>Browser</button>
        </nav>

        <button
          onClick={() => setDarkMode(!darkMode)}
          aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          style={{
            padding: "var(--space-2)", borderRadius: "var(--radius-md)",
            border: "1px solid var(--color-border)", background: "var(--color-surface-2)",
            color: "var(--color-text-muted)", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          {darkMode
            ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
            : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          }
        </button>
      </header>

      {/* Body */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden", position: "relative" }}>

        {/* Desktop: always-visible sidebar */}
        <div style={{
          width: 220, flexShrink: 0, overflowY: "auto",
          display: "flex" ,
        }}>
          <MissionStatusSidebar sessionId={sessionId} />
        </div>

        {/* Center: chat or mobile panels */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
          <div style={{ flex: 1, overflowY: "auto" }}>
            <MessageList messages={messages} isLoading={isLoading} />
            <div ref={messagesEndRef} />
          </div>
          <ChatInput
            input={input}
            isLoading={isLoading}
            onInputChange={handleInputChange}
            onSubmit={handleFormSubmit}
            onStop={stop}
          />
        </div>

        {/* Desktop: browser preview panel */}
        <div style={{ width: 320, flexShrink: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <BrowserPreviewPanel sessionId={sessionId} />
        </div>
      </div>

      {disclaimer.show && (
        <DisclaimerModal
          targetUrl={disclaimer.targetUrl}
          onConfirm={handleDisclaimerConfirm}
          onCancel={handleDisclaimerCancel}
        />
      )}
    </div>
  );
}
