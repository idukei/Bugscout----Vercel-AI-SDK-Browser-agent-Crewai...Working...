from __future__ import annotations
import asyncio
import json
import logging
import uuid
from crewai.flow.flow import Flow, listen, start
from backend.app.state.bug_hunting_state import BugHuntingState
from backend.app.crews.recon.recon_crew import build_recon_crew
from backend.app.crews.intelligence.intelligence_crew import build_intelligence_crew
from backend.app.crews.exploit.exploit_crew import build_exploit_crew
from backend.app.crews.reporting.report_crew import build_report_crew

logger = logging.getLogger(__name__)


class BugHuntingFlow(Flow[BugHuntingState]):

    @start()
    def initialize_mission(self) -> str:
        if not self.state.session_id:
            self.state.session_id = str(uuid.uuid4())
        self.state.status = "running"
        self.state.current_crew = "initialization"
        logger.info(f"Mission initialized: {self.state.session_id} -> {self.state.target_url}")
        return "mission_initialized"

    @listen("mission_initialized")
    def run_reconnaissance(self, event: str) -> str:
        try:
            self.state.current_crew = "recon"
            logger.info(f"[{self.state.session_id}] Starting Recon Crew")
            crew = build_recon_crew(self.state)
            result = crew.kickoff()
            raw = result.raw if hasattr(result, "raw") else str(result)
            try:
                data = json.loads(raw)
            except json.JSONDecodeError:
                data = {"raw_output": raw}
            if "forms" in data and isinstance(data["forms"], list):
                from backend.app.state.bug_hunting_state import Form, FormField
                for f in data["forms"]:
                    fields = [FormField(**field) for field in f.get("fields", [])]
                    self.state.forms.append(Form(
                        action=f.get("action", ""),
                        method=f.get("method", "GET"),
                        fields=fields,
                        page_url=f.get("page_url", ""),
                    ))
            if "technologies" in data and isinstance(data["technologies"], list):
                self.state.technologies = list(set(self.state.technologies + data["technologies"]))
            if "api_endpoints" in data and isinstance(data["api_endpoints"], list):
                from backend.app.state.bug_hunting_state import Endpoint
                for ep in data["api_endpoints"]:
                    self.state.endpoints.append(Endpoint(
                        url=ep.get("url", ""),
                        method=ep.get("method", "GET"),
                        params=ep.get("params", []),
                        source="recon",
                    ))
            if "cookies" in data and isinstance(data["cookies"], list):
                from backend.app.state.bug_hunting_state import Cookie
                for c in data["cookies"]:
                    self.state.cookies.append(Cookie(**c))
            if "headers" in data and isinstance(data["headers"], dict):
                self.state.headers.update(data["headers"])
            self.state.recon_complete = True
            logger.info(f"[{self.state.session_id}] Recon complete. Forms: {len(self.state.forms)}, Technologies: {self.state.technologies}")
            return "recon_complete"
        except Exception as e:
            logger.error(f"[{self.state.session_id}] Recon failed: {e}")
            self.state.error = f"Recon error: {str(e)}"
            self.state.recon_complete = True
            return "recon_complete"

    @listen("mission_initialized")
    def run_intelligence(self, event: str) -> str:
        try:
            self.state.current_crew = "intelligence"
            logger.info(f"[{self.state.session_id}] Starting Intelligence Crew")
            crew = build_intelligence_crew(self.state)
            result = crew.kickoff()
            raw = result.raw if hasattr(result, "raw") else str(result)
            try:
                data = json.loads(raw)
            except json.JSONDecodeError:
                data = {"raw_output": raw}
            if "subdomains" in data and isinstance(data["subdomains"], list):
                self.state.subdomains = list(set(self.state.subdomains + data["subdomains"]))
            if "cves" in data and isinstance(data["cves"], list):
                from backend.app.state.bug_hunting_state import CVE
                for cve in data["cves"]:
                    self.state.cves.append(CVE(
                        cve_id=cve.get("cve_id", ""),
                        cvss_score=float(cve.get("cvss_score", 0.0)),
                        description=cve.get("description", ""),
                        technology=cve.get("technology", ""),
                        exploit_available=cve.get("exploit_available", False),
                    ))
            self.state.intelligence_complete = True
            logger.info(f"[{self.state.session_id}] Intelligence complete. Subdomains: {len(self.state.subdomains)}, CVEs: {len(self.state.cves)}")
            return "intelligence_complete"
        except Exception as e:
            logger.error(f"[{self.state.session_id}] Intelligence failed: {e}")
            self.state.intelligence_complete = True
            return "intelligence_complete"

    @listen("recon_complete")
    def run_exploit(self, event: str) -> str:
        while not self.state.intelligence_complete:
            import time
            time.sleep(2)
        if self.state.exploit_rounds >= self.state.max_exploit_rounds:
            logger.info(f"[{self.state.session_id}] Max exploit rounds reached: {self.state.exploit_rounds}")
            return "exploit_complete"
        try:
            self.state.current_crew = "exploit"
            self.state.exploit_rounds += 1
            logger.info(f"[{self.state.session_id}] Starting Exploit Crew (round {self.state.exploit_rounds})")
            crew = build_exploit_crew(self.state)
            result = crew.kickoff()
            raw = result.raw if hasattr(result, "raw") else str(result)
            try:
                data = json.loads(raw)
            except json.JSONDecodeError:
                data = {"raw_output": raw}
            if "hypotheses" in data and isinstance(data["hypotheses"], list):
                from backend.app.state.bug_hunting_state import ExploitHypothesis
                for h in data["hypotheses"]:
                    self.state.exploit_hypotheses.append(ExploitHypothesis(**h))
            if "vulnerabilities" in data and isinstance(data["vulnerabilities"], list):
                from backend.app.state.bug_hunting_state import Vulnerability
                for v in data["vulnerabilities"]:
                    self.state.vulnerabilities.append(Vulnerability(
                        title=v.get("title", ""),
                        vuln_type=v.get("vuln_type", ""),
                        severity=v.get("severity", "Medium"),
                        cvss_vector=v.get("cvss_vector", ""),
                        cvss_score=float(v.get("cvss_score", 0.0)),
                        url=v.get("url", ""),
                        parameter=v.get("parameter", ""),
                        payload=v.get("payload", ""),
                        evidence=v.get("evidence", ""),
                        screenshot_path=v.get("screenshot_path", ""),
                        business_impact=v.get("business_impact", ""),
                        remediation=v.get("remediation", ""),
                        crew="exploit",
                    ))
            new_endpoints = data.get("new_endpoints", [])
            if new_endpoints and self.state.exploit_rounds < self.state.max_exploit_rounds:
                from backend.app.state.bug_hunting_state import Endpoint
                for ep in new_endpoints:
                    self.state.endpoints.append(Endpoint(url=ep.get("url", ""), method=ep.get("method", "GET"), source="exploit_discovery"))
                logger.info(f"[{self.state.session_id}] New endpoints discovered, scheduling another exploit round")
                return "recon_complete"
            self.state.exploit_complete = True
            logger.info(f"[{self.state.session_id}] Exploit complete. Vulnerabilities: {len(self.state.vulnerabilities)}")
            return "exploit_complete"
        except Exception as e:
            logger.error(f"[{self.state.session_id}] Exploit failed: {e}")
            self.state.exploit_complete = True
            return "exploit_complete"

    @listen("exploit_complete")
    def run_report(self, event: str) -> str:
        try:
            self.state.current_crew = "report"
            logger.info(f"[{self.state.session_id}] Starting Report Crew")
            crew = build_report_crew(self.state)
            result = crew.kickoff()
            raw = result.raw if hasattr(result, "raw") else str(result)
            self.state.status = "completed"
            self.state.current_crew = "done"
            logger.info(f"[{self.state.session_id}] Mission complete.")
            return raw
        except Exception as e:
            logger.error(f"[{self.state.session_id}] Report failed: {e}")
            self.state.status = "error"
            return json.dumps({"error": str(e)})
