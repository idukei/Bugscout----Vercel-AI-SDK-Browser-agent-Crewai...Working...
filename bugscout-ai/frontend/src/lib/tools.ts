import { z } from "zod";

export const bugscoutTools = {
  launchRecon: {
    description:
      "Launch the Reconnaissance and Intelligence crews against a target URL. Always call this FIRST before any exploitation. Performs surface mapping, technology fingerprinting, OSINT subdomain discovery and CVE lookup in parallel.",
    parameters: z.object({
      target_url: z
        .string()
        .url()
        .describe("The target URL to analyze. Must be a valid URL including protocol (https://)."),
      session_id: z
        .string()
        .optional()
        .describe("Optional session ID to resume an existing mission. Omit to start a new mission."),
      scope: z
        .array(z.string())
        .optional()
        .describe("List of URLs/domains within scope. Defaults to the target_url domain."),
      authorization_confirmed: z
        .boolean()
        .describe("MUST be true. Confirms the analyst has explicit legal authorization to test this target."),
    }),
  },

  launchIntelligence: {
    description:
      "Launch additional OSINT intelligence gathering for an existing mission session. Queries crt.sh for subdomains, Wayback Machine for historical endpoints, and NVD for CVEs related to detected technologies.",
    parameters: z.object({
      session_id: z
        .string()
        .describe("The session ID of the existing mission from launchRecon."),
      target_url: z
        .string()
        .url()
        .describe("The target URL (must match the session's target)."),
      authorization_confirmed: z
        .boolean()
        .describe("MUST be true. Authorization confirmation."),
    }),
  },

  launchExploit: {
    description:
      "Launch the Exploit crew against a target after recon is complete. Executes the Exploit Intelligence research phase first (online technique research), then runs Injection, Auth, and File/SSRF specialists with intelligence-driven payloads.",
    parameters: z.object({
      session_id: z
        .string()
        .describe("The session ID from launchRecon. Recon must be complete before calling this."),
      target_url: z
        .string()
        .url()
        .describe("The target URL."),
      authorization_confirmed: z
        .boolean()
        .describe("MUST be true. Authorization confirmation."),
    }),
  },

  getReport: {
    description:
      "Retrieve the final security report for a completed mission. Returns structured JSON with executive summary, CVSS-scored findings, attack surface map, and top 5 remediation recommendations.",
    parameters: z.object({
      session_id: z
        .string()
        .describe("The session ID of the mission to report on."),
      target_url: z
        .string()
        .url()
        .describe("The target URL of the mission."),
    }),
  },
};
