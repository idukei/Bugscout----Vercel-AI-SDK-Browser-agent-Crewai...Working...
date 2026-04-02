"use client";
import { useEffect, useRef, useState } from "react";

export interface MissionStatus {
  session_id: string;
  status: string;
  current_crew: string;
  recon_complete: boolean;
  intelligence_complete: boolean;
  exploit_complete: boolean;
  exploit_rounds: number;
  vulnerabilities_count: number;
  technologies: string[];
  forms_count: number;
  endpoints_count: number;
  subdomains_count: number;
  error: string;
}

const BACKEND_URL = process.env.NEXT_PUBLIC_BUGSCOUT_BACKEND_URL ?? "http://localhost:8000";

export function useStatusStream(sessionId: string | null) {
  const [status, setStatus] = useState<MissionStatus | null>(null);
  const [events, setEvents] = useState<string[]>([]);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!sessionId) return;

    const poll = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/status/${sessionId}`);
        if (res.ok) {
          const data = await res.json();
          setStatus(data);
        }
      } catch {}
    };

    poll();
    const interval = setInterval(poll, 3000);

    const es = new EventSource(`${BACKEND_URL}/status/${sessionId}/stream`);
    esRef.current = es;
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.type !== "ping") {
          setEvents((prev) => [...prev.slice(-49), e.data]);
        }
        if (data.status) {
          setStatus((prev) => prev ? { ...prev, status: data.status, current_crew: data.current_crew ?? prev.current_crew, vulnerabilities_count: data.vuln_count ?? prev.vulnerabilities_count } : null);
        }
      } catch {}
    };
    es.onerror = () => { es.close(); };

    return () => {
      clearInterval(interval);
      esRef.current?.close();
    };
  }, [sessionId]);

  return { status, events };
}
