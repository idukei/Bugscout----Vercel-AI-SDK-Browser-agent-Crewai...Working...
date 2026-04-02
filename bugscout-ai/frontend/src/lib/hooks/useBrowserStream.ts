"use client";
import { useEffect, useRef, useState } from "react";

export interface BrowserEvent {
  type: string;
  crew?: string;
  status?: string;
  detail?: string;
  action?: string;
  url?: string;
  vulnerability?: { title: string; severity: string };
}

const BACKEND_URL = (process.env.NEXT_PUBLIC_BUGSCOUT_BACKEND_URL ?? "http://localhost:8000").replace(/^http/, "ws");

export function useBrowserStream(sessionId: string | null) {
  const [events, setEvents] = useState<BrowserEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    const ws = new WebSocket(`${BACKEND_URL}/browser-stream/${sessionId}`);
    wsRef.current = ws;
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onerror = () => setConnected(false);
    ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data) as BrowserEvent;
        if (data.type !== "ping") {
          setEvents((prev) => [...prev.slice(-99), data]);
        }
      } catch {}
    };
    return () => { ws.close(); };
  }, [sessionId]);

  return { events, connected };
}
