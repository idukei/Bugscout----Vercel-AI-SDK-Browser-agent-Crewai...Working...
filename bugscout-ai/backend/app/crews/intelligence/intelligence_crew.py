from __future__ import annotations
from crewai import Agent, Crew, Task, Process
from backend.app.tools.osint_tools import CrtShSubdomainTool, NVDCveLookupTool, WaybackMachineTool
from backend.app.state.bug_hunting_state import BugHuntingState
from urllib.parse import urlparse


def build_intelligence_crew(state: BugHuntingState) -> Crew:
    domain = urlparse(state.target_url).netloc

    osint_tools = [
        CrtShSubdomainTool(),
        WaybackMachineTool(),
    ]

    cve_tools = [
        NVDCveLookupTool(),
    ]

    osint_analyst = Agent(
        role="OSINT Intelligence Analyst",
        goal="Gather passive intelligence about the target using only public sources: subdomains via Certificate Transparency, historical URLs via Wayback Machine, and security header misconfiguration analysis.",
        backstory=(
            "You are an OSINT specialist with deep expertise in passive reconnaissance. "
            "You never interact directly with the target system. Instead, you extract maximum intelligence from public records: "
            "certificate transparency logs, web archive data, DNS records, and public databases. "
            "Your intelligence feeds directly into the active exploitation phase."
        ),
        tools=osint_tools,
        verbose=True,
        allow_delegation=False,
        max_iter=10,
    )

    cve_specialist = Agent(
        role="CVE & Vulnerability Intelligence Specialist",
        goal="Query the NVD database for CVEs related to each detected technology with CVSS >= 7.0, compare affected versions with detected versions, and assess exploitability.",
        backstory=(
            "You are a vulnerability intelligence analyst who tracks CVEs across all major web technologies. "
            "Given a technology stack, you can rapidly identify which CVEs apply, which have public exploits, "
            "and how to verify exploitability in a target environment. "
            "You prioritize critical and high severity vulnerabilities that have the most realistic exploitation path."
        ),
        tools=cve_tools,
        verbose=True,
        allow_delegation=False,
        max_iter=15,
    )

    task_osint = Task(
        description=(
            f"Perform passive OSINT intelligence gathering for domain: {domain}. "
            "1. Query crt.sh for all subdomains via Certificate Transparency logs. "
            "2. Query Wayback Machine CDX API for historical URLs and endpoints. "
            "3. Identify potentially active historical endpoints that may still be accessible. "
            "4. Flag any subdomains that appear to be staging/dev/admin environments. "
            "Return JSON: subdomains[], historical_urls[], interesting_historical_paths[], dev_subdomains[]."
        ),
        expected_output="JSON with discovered subdomains from CT logs, historical URLs from Wayback Machine, and flagged interesting paths.",
        agent=osint_analyst,
    )

    technologies_list = ", ".join(state.technologies) if state.technologies else "unknown (will be determined from recon)"

    task_cve = Task(
        description=(
            f"Look up CVEs for the detected technology stack: {technologies_list}. "
            "For each technology: "
            "1. Query NVD API filtering for CVSS score >= 7.0. "
            "2. Document CVE ID, score, CVSS vector, affected versions. "
            "3. Compare with detected version if available. "
            "4. Note if public exploit exists (check description for 'exploit', 'PoC', 'proof-of-concept'). "
            "5. Suggest how to verify exploitability against the target. "
            "Prioritize CRITICAL (9.0+) and HIGH (7.0-8.9) severity CVEs. "
            "Return JSON: cves[] with cve_id, cvss_score, technology, description, exploit_available, verification_method."
        ),
        expected_output="JSON array of relevant CVEs with CVSS >= 7.0, organized by technology, with exploit availability and verification guidance.",
        agent=cve_specialist,
        context=[task_osint],
    )

    return Crew(
        agents=[osint_analyst, cve_specialist],
        tasks=[task_osint, task_cve],
        process=Process.sequential,
        memory=True,
        verbose=True,
    )
