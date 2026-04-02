from __future__ import annotations
from crewai import Agent, Crew, Task, Process
from crewai.memory import ShortTermMemory, LongTermMemory, EntityMemory
from backend.app.tools.browser_tools import (
    BrowserSnapshotTool,
    BrowserNavigateTool,
    BrowserEvalTool,
    BrowserNetworkRequestsTool,
    BrowserNetworkHarTool,
    BrowserCookiesTool,
    BrowserScreenshotTool,
)
from backend.app.state.bug_hunting_state import BugHuntingState


def build_recon_crew(state: BugHuntingState) -> Crew:
    session = f"recon_{state.session_id}"

    scout_tools = [
        BrowserNavigateTool(session=session),
        BrowserSnapshotTool(session=session),
        BrowserEvalTool(session=session),
        BrowserScreenshotTool(session=session),
    ]

    tech_tools = [
        BrowserEvalTool(session=session),
        BrowserSnapshotTool(session=session),
        BrowserCookiesTool(session=session),
    ]

    mapper_tools = [
        BrowserNavigateTool(session=session),
        BrowserNetworkRequestsTool(session=session),
        BrowserNetworkHarTool(session=session),
        BrowserEvalTool(session=session),
    ]

    web_scout = Agent(
        role="Web Scout Specialist",
        goal="Perform complete surface mapping of the target web application, identifying all forms, endpoints, links, authentication areas and sensitive HTML comments.",
        backstory=(
            "You are an elite web application security researcher with 10+ years of experience in reconnaissance. "
            "You navigate web applications with the eye of a pentester, identifying every form, link, input and potential attack surface. "
            "You understand how modern web applications are structured and know exactly what to look for."
        ),
        tools=scout_tools,
        verbose=True,
        allow_delegation=False,
        max_iter=15,
    )

    tech_fingerprinter = Agent(
        role="Technology Fingerprinting Expert",
        goal="Identify with precision the complete technology stack of the target: framework, CMS, server, libraries, versions, WAF presence, and security header configuration.",
        backstory=(
            "You are a security researcher specialized in technology identification. "
            "You can detect frameworks, CMS, server software and version information from HTTP headers, HTML meta tags, JavaScript globals, cookie names and URL patterns. "
            "You have an encyclopedic knowledge of how different frameworks expose themselves."
        ),
        tools=tech_tools,
        verbose=True,
        allow_delegation=False,
        max_iter=10,
    )

    api_mapper = Agent(
        role="API & Endpoint Discovery Specialist",
        goal="Reveal the complete backend API architecture by capturing XHR/fetch network traffic, analyzing JavaScript source code for hardcoded routes, and documenting all discovered API endpoints with their parameters.",
        backstory=(
            "You specialize in uncovering hidden API endpoints that never appear in static HTML. "
            "By instrumenting the browser network layer and analyzing JavaScript bundles, you can reconstruct the complete backend architecture that a web application uses. "
            "You know exactly how React, Vue, Angular and other SPAs communicate with their backends."
        ),
        tools=mapper_tools,
        verbose=True,
        allow_delegation=False,
        max_iter=10,
    )

    task_scout = Task(
        description=(
            f"Navigate to {state.target_url} and perform comprehensive surface mapping. "
            "1. Visit all accessible pages following links up to depth 3. "
            "2. Extract ALL forms with their fields (name, type, HTTP method, action URL). "
            "3. Identify authentication areas (login, register, password recovery). "
            "4. Search for HTML comments revealing sensitive information (internal paths, credentials, developer notes). "
            "5. List all unique URLs discovered. "
            "Return a structured JSON with: forms[], links[], auth_pages[], sensitive_comments[], page_count."
        ),
        expected_output="JSON object with complete surface mapping: forms array with fields, discovered links, authentication pages, sensitive HTML comments found.",
        agent=web_scout,
    )

    task_tech = Task(
        description=(
            f"Analyze {state.target_url} to identify the complete technology stack. "
            "1. Examine HTTP response headers (Server, X-Powered-By, X-Generator, X-Framework). "
            "2. Check HTML meta tags especially 'generator'. "
            "3. Detect JavaScript framework globals in window object (React, Vue, Angular, jQuery). "
            "4. Identify CMS by URL structure and resource paths (WordPress wp-content, Drupal sites/default). "
            "5. Analyze cookie names for framework fingerprints (PHPSESSID=PHP, JSESSIONID=Java). "
            "6. Check security headers: CSP, HSTS, X-Frame-Options, X-Content-Type-Options. "
            "7. Detect WAF presence via response to special characters. "
            "Return structured JSON: technologies[], versions{}, security_headers{}, cookies_security{}, waf_detected bool."
        ),
        expected_output="JSON with identified technologies, versions, security headers analysis, cookie security flags and WAF detection result.",
        agent=tech_fingerprinter,
        context=[task_scout],
    )

    task_mapper = Task(
        description=(
            f"Discover all hidden API endpoints for {state.target_url} by network traffic analysis. "
            "1. Navigate the application capturing all XHR/fetch requests. "
            "2. Filter API calls (JSON responses, /api/ paths, GraphQL endpoints). "
            "3. Analyze loaded JavaScript files for hardcoded API routes and configuration. "
            "4. Document all parameters found in URLs and request bodies, especially sensitive ones (id, user_id, token, admin, role). "
            "5. Export network HAR for complete traffic record. "
            "Return JSON: api_endpoints[] with url/method/params, js_config_leaks[], sensitive_params[]."
        ),
        expected_output="JSON with discovered API endpoints, their HTTP methods and parameters, JavaScript configuration leaks, and sensitive parameter names.",
        agent=api_mapper,
        context=[task_scout, task_tech],
    )

    return Crew(
        agents=[web_scout, tech_fingerprinter, api_mapper],
        tasks=[task_scout, task_tech, task_mapper],
        process=Process.sequential,
        memory=True,
        verbose=True,
    )
