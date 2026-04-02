import { createOpenAI } from "@ai-sdk/openai";
import { streamText, wrapLanguageModel } from "ai";
import { BUGSCOUT_SYSTEM_PROMPT } from "@/lib/system-prompt";
import { bugscoutTools } from "@/lib/tools";
import { bugscoutMiddleware, setReconCache } from "@/lib/middleware";
import {
  backendLaunchRecon,
  backendLaunchIntelligence,
  backendLaunchExploit,
  backendGetReport,
} from "@/lib/backend-client";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const fireworks = createOpenAI({
  baseURL: "https://api.fireworks.ai/inference/v1",
  apiKey: process.env.FIREWORKS_API_KEY ?? "",
});

const baseModel = fireworks("accounts/fireworks/models/llama-v3p1-405b-instruct");
const model = wrapLanguageModel({ model: baseModel, middleware: bugscoutMiddleware });

export async function POST(request: Request) {
  try {
    const body = await request.json() as {
      messages: Array<{ role: string; content: string }>;
    };
    const { messages } = body;

    const result = streamText({
      model,
      system: BUGSCOUT_SYSTEM_PROMPT,
      messages,
      maxSteps: 20,
      tools: {
        launchRecon: {
          ...bugscoutTools.launchRecon,
          execute: async ({ target_url, session_id, scope, authorization_confirmed }) => {
            if (!authorization_confirmed) {
              return {
                error: "Authorization not confirmed. The analyst must confirm legal authorization before scanning.",
                status: "blocked",
              };
            }
            try {
              const result = await backendLaunchRecon({
                target_url,
                session_id,
                scope,
                authorization_confirmed,
                max_exploit_rounds: 3,
              });
              if (result.session_id) {
                setReconCache(target_url, result);
              }
              return {
                status: result.status,
                session_id: result.session_id,
                message: result.message,
                phase: "recon_and_intelligence_launched",
                target_url,
              };
            } catch (error) {
              const message = error instanceof Error ? error.message : String(error);
              return { error: message, status: "error", target_url };
            }
          },
        },

        launchIntelligence: {
          ...bugscoutTools.launchIntelligence,
          execute: async ({ session_id, target_url, authorization_confirmed }) => {
            if (!authorization_confirmed) {
              return { error: "Authorization not confirmed.", status: "blocked" };
            }
            try {
              const result = await backendLaunchIntelligence({
                target_url,
                session_id,
                authorization_confirmed,
              });
              return {
                status: result.status,
                session_id: result.session_id,
                message: result.message,
                phase: "intelligence_launched",
              };
            } catch (error) {
              const message = error instanceof Error ? error.message : String(error);
              return { error: message, status: "error" };
            }
          },
        },

        launchExploit: {
          ...bugscoutTools.launchExploit,
          execute: async ({ session_id, target_url, authorization_confirmed }) => {
            if (!authorization_confirmed) {
              return { error: "Authorization not confirmed.", status: "blocked" };
            }
            try {
              const result = await backendLaunchExploit({
                target_url,
                session_id,
                authorization_confirmed,
              });
              return {
                status: result.status,
                session_id: result.session_id,
                message: result.message ?? "Exploit crew launched.",
                phase: "exploit_launched",
                note: "The Exploit Intelligence research phase runs first before active testing.",
              };
            } catch (error) {
              const message = error instanceof Error ? error.message : String(error);
              return { error: message, status: "error" };
            }
          },
        },

        getReport: {
          ...bugscoutTools.getReport,
          execute: async ({ session_id, target_url }) => {
            try {
              const result = await backendGetReport(session_id, target_url);
              if (result.status === "running") {
                return {
                  status: "running",
                  message: "Mission still in progress. Check back in a moment.",
                  session_id,
                };
              }
              if (result.status === "error") {
                return { status: "error", error: result.error, session_id };
              }
              return {
                status: "completed",
                session_id,
                report: result.report,
                phase: "report_retrieved",
              };
            } catch (error) {
              const message = error instanceof Error ? error.message : String(error);
              return { error: message, status: "error" };
            }
          },
        },
      },
      onError: ({ error }) => {
        console.error("[BugScout API Route] streamText error:", error);
      },
    });

    return result.toDataStreamResponse({
      sendUsage: true,
      sendReasoning: false,
    });
  } catch (error) {
    console.error("[BugScout API Route] Request error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error", details: error instanceof Error ? error.message : String(error) }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
