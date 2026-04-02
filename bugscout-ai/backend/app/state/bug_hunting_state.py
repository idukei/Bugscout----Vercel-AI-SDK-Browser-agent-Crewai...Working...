from __future__ import annotations
from typing import Any
from pydantic import BaseModel, Field


class FormField(BaseModel):
    name: str
    field_type: str
    required: bool = False
    value: str = ""


class Form(BaseModel):
    action: str
    method: str
    fields: list[FormField] = []
    page_url: str = ""


class Endpoint(BaseModel):
    url: str
    method: str
    params: list[str] = []
    source: str = ""


class Cookie(BaseModel):
    name: str
    value: str
    http_only: bool = False
    secure: bool = False
    same_site: str = ""
    domain: str = ""
    path: str = "/"


class CVE(BaseModel):
    cve_id: str
    cvss_score: float
    description: str
    affected_versions: list[str] = []
    technology: str = ""
    exploit_available: bool = False


class Vulnerability(BaseModel):
    title: str
    vuln_type: str
    severity: str
    cvss_vector: str = ""
    cvss_score: float = 0.0
    url: str
    parameter: str = ""
    payload: str = ""
    evidence: str = ""
    screenshot_path: str = ""
    business_impact: str = ""
    remediation: str = ""
    crew: str = ""


class ExploitHypothesis(BaseModel):
    technique: str
    vuln_type: str
    target_param: str
    payload_family: str
    confidence: float
    rationale: str
    source: str
    freshness_score: float = 1.0
    validation_cost: str = "low"
    noise_risk: str = "low"


class BugHuntingState(BaseModel):
    session_id: str = ""
    target_url: str = ""
    scope: list[str] = []
    technologies: list[str] = []
    forms: list[Form] = []
    endpoints: list[Endpoint] = []
    headers: dict[str, str] = {}
    cookies: list[Cookie] = []
    subdomains: list[str] = []
    cves: list[CVE] = []
    exploit_research_queries: list[str] = []
    exploit_research_sources: list[dict[str, Any]] = []
    exploit_hypotheses: list[ExploitHypothesis] = []
    vulnerabilities: list[Vulnerability] = []
    exploit_rounds: int = 0
    recon_complete: bool = False
    intelligence_complete: bool = False
    exploit_complete: bool = False
    authorization_confirmed: bool = False
    max_exploit_rounds: int = 3
    status: str = "initialized"
    current_crew: str = ""
    error: str = ""
