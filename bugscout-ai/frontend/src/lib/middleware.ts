import type { LanguageModelV1Middleware } from "ai";

interface InvocationLog {
  timestamp: string;
  sessionId?: string;
  inputTokens?: number;
  outputTokens?: number;
  toolCalls?: string[];
  durationMs?: number;
  error?: string;
}

const invocationLog: InvocationLog[] = [];
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const reconCache = new Map<string, { result: unknown; cachedAt: number }>();

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_CALLS = 30;
const RECON_CACHE_TTL_MS = 5 * 60_000;

function getRateLimitKey(messages: unknown[]): string {
  const arr = messages as Array<{ content?: unknown }>;
  const lastMsg = arr[arr.length - 1];
  const content = typeof lastMsg?.content === "string" ? lastMsg.content : "";
  return content.substring(0, 50);
}

export const bugscoutMiddleware: LanguageModelV1Middleware = {
  wrapGenerate: async ({ doGenerate, params }) => {
    const startTime = Date.now();
    const log: InvocationLog = { timestamp: new Date().toISOString() };

    const promptMessages = (params as { prompt?: unknown }).prompt;
    const key = getRateLimitKey(Array.isArray(promptMessages) ? promptMessages : []);
    const now = Date.now();
    const rateEntry = rateLimitMap.get(key) ?? { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };

    if (now > rateEntry.resetAt) {
      rateEntry.count = 0;
      rateEntry.resetAt = now + RATE_LIMIT_WINDOW_MS;
    }

    rateEntry.count++;
    rateLimitMap.set(key, rateEntry);

    if (rateEntry.count > RATE_LIMIT_MAX_CALLS) {
      throw new Error(`Rate limit exceeded: ${RATE_LIMIT_MAX_CALLS} calls per minute.`);
    }

    try {
      const result = await doGenerate();
      log.durationMs = Date.now() - startTime;
      log.inputTokens = result.usage?.promptTokens;
      log.outputTokens = result.usage?.completionTokens;
      const toolCalls = result.toolCalls ?? [];
      log.toolCalls = toolCalls.map((tc: { toolName?: string }) => tc.toolName ?? "unknown");
      invocationLog.push(log);
      return result;
    } catch (error) {
      log.error = error instanceof Error ? error.message : String(error);
      log.durationMs = Date.now() - startTime;
      invocationLog.push(log);
      throw error;
    }
  },

  wrapStream: async ({ doStream, params }) => {
    const startTime = Date.now();
    const log: InvocationLog = { timestamp: new Date().toISOString() };
    const promptMessages = (params as { prompt?: unknown }).prompt;
    const messagesArr = Array.isArray(promptMessages) ? promptMessages : [];

    const targetMatch = messagesArr
      .map((m: unknown) => {
        const msg = m as { content?: unknown };
        return typeof msg.content === "string" ? msg.content : "";
      })
      .join(" ")
      .match(/https?:\/\/[^\s]+/);

    if (targetMatch) {
      const cacheKey = `recon:${targetMatch[0]}`;
      const cached = reconCache.get(cacheKey);
      if (cached && Date.now() - cached.cachedAt < RECON_CACHE_TTL_MS) {
        console.info(`[BugScout Middleware] Recon cache hit for ${targetMatch[0]}`);
      }
    }

    try {
      const streamResult = await doStream();
      log.durationMs = Date.now() - startTime;
      invocationLog.push(log);
      return streamResult;
    } catch (error) {
      log.error = error instanceof Error ? error.message : String(error);
      log.durationMs = Date.now() - startTime;
      invocationLog.push(log);
      throw error;
    }
  },
};

export function getInvocationLog(): InvocationLog[] {
  return [...invocationLog];
}

export function setReconCache(targetUrl: string, result: unknown): void {
  reconCache.set(`recon:${targetUrl}`, { result, cachedAt: Date.now() });
}

export function getReconCache(targetUrl: string): unknown | null {
  const cached = reconCache.get(`recon:${targetUrl}`);
  if (cached && Date.now() - cached.cachedAt < RECON_CACHE_TTL_MS) {
    return cached.result;
  }
  return null;
}
