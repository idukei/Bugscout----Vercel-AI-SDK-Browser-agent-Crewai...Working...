const BACKEND_URL = process.env.BUGSCOUT_BACKEND_URL ?? "http://localhost:8000";

interface BackendRequest {
  target_url: string;
  session_id?: string;
  scope?: string[];
  authorization_confirmed: boolean;
  max_exploit_rounds?: number;
}

interface BackendResponse {
  session_id: string;
  status: string;
  message?: string;
  report?: unknown;
  error?: string;
}

interface MissionStatus {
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

async function backendFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${BACKEND_URL}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options?.headers ?? {}) },
    signal: AbortSignal.timeout(300_000),
  });
  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(`Backend ${path} returned ${response.status}: ${errorText}`);
  }
  return response.json() as Promise<T>;
}

export async function backendLaunchRecon(request: BackendRequest): Promise<BackendResponse> {
  return backendFetch<BackendResponse>("/recon", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function backendLaunchIntelligence(request: BackendRequest): Promise<BackendResponse> {
  return backendFetch<BackendResponse>("/intelligence", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function backendLaunchExploit(request: BackendRequest): Promise<BackendResponse> {
  return backendFetch<BackendResponse>("/exploit", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function backendGetReport(session_id: string, target_url: string): Promise<BackendResponse> {
  return backendFetch<BackendResponse>("/report", {
    method: "POST",
    body: JSON.stringify({ session_id, target_url, authorization_confirmed: true }),
  });
}

export async function backendGetStatus(session_id: string): Promise<MissionStatus> {
  return backendFetch<MissionStatus>(`/status/${session_id}`);
}

export async function backendHealthCheck(): Promise<{ status: string }> {
  return backendFetch<{ status: string }>("/health");
}
