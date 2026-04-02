from __future__ import annotations
import json
from crewai import Agent, Crew, Task, Process
from backend.app.state.bug_hunting_state import BugHuntingState


def build_report_crew(state: BugHuntingState) -> Crew:
    vulnerabilities_str = json.dumps([v.model_dump() for v in state.vulnerabilities], indent=2) if state.vulnerabilities else "[]"
    technologies_str = json.dumps(state.technologies)
    forms_count = len(state.forms)
    endpoints_count = len(state.endpoints)
    subdomains_str = json.dumps(state.subdomains)
    cves_str = json.dumps([c.model_dump() for c in state.cves], indent=2) if state.cves else "[]"

    report_writer = Agent(
        role="Security Report Writer",
        goal="Consolidate all mission findings into a professional, structured and actionable security report with CVSS scores, business impact analysis, and concrete remediation steps.",
        backstory=(
            "You are a senior security consultant who specializes in translating technical vulnerability findings into "
            "clear, actionable reports for both technical teams and executive leadership. "
            "You understand CVSS scoring, business risk assessment, and how to prioritize remediation efforts by impact and effort. "
            "Your reports are the gold standard in the industry: precise, comprehensive and immediately actionable."
        ),
        tools=[],
        verbose=True,
        allow_delegation=False,
        max_iter=5,
    )

    task_report = Task(
        description=(
            f"Generate a complete professional security report for mission on: {state.target_url}\n\n"
            f"MISSION DATA:\n"
            f"Technologies detected: {technologies_str}\n"
            f"Forms analyzed: {forms_count}\n"
            f"Endpoints discovered: {endpoints_count}\n"
            f"Subdomains found: {subdomains_str}\n"
            f"CVEs evaluated: {cves_str}\n"
            f"Vulnerabilities confirmed: {vulnerabilities_str}\n\n"
            "Generate a report with these sections:\n"
            "1. EXECUTIVE SUMMARY: Non-technical risk overview, suitable for C-Suite. 2-3 paragraphs.\n"
            "2. GLOBAL RISK RATING: Critical/High/Medium/Low/Informational with justification.\n"
            "3. ATTACK SURFACE: Summary of technologies, endpoints, forms and subdomains discovered.\n"
            "4. FINDINGS: For each vulnerability:\n"
            "   - Title (descriptive, CVE-style)\n"
            "   - Severity + CVSS 3.1 vector and score\n"
            "   - Affected URL and parameter\n"
            "   - Proof of Concept payload\n"
            "   - Evidence description\n"
            "   - Business impact\n"
            "   - Specific remediation steps for the detected technology stack\n"
            "5. TOP 5 RECOMMENDATIONS: Most urgent actions prioritized by impact/effort.\n"
            "6. APPENDIX: Full list of tested endpoints and parameters.\n\n"
            "Return the complete report as structured JSON with all sections."
        ),
        expected_output="Complete structured security report in JSON format with executive summary, risk rating, attack surface, detailed findings with CVSS scores, top 5 recommendations and appendix.",
        agent=report_writer,
    )

    return Crew(
        agents=[report_writer],
        tasks=[task_report],
        process=Process.sequential,
        memory=False,
        verbose=True,
    )
