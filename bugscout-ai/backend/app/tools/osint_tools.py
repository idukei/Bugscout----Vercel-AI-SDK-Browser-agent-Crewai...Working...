from __future__ import annotations
import json
import httpx
from crewai.tools import BaseTool


class CrtShSubdomainTool(BaseTool):
    name: str = "crtsh_subdomain_lookup"
    description: str = "Queries crt.sh Certificate Transparency logs to discover subdomains for a given domain."

    def _run(self, domain: str) -> str:
        try:
            url = f"https://crt.sh/?q=%.{domain}&output=json"
            with httpx.Client(timeout=30) as client:
                response = client.get(url)
                if response.status_code == 200:
                    data = response.json()
                    subdomains = list({entry.get("name_value", "").replace("*.", "") for entry in data if entry.get("name_value")})
                    subdomains = [s for s in subdomains if s and not s.startswith("*")]
                    return json.dumps({"domain": domain, "subdomains": subdomains, "count": len(subdomains)})
                return json.dumps({"error": f"HTTP {response.status_code}", "subdomains": []})
        except Exception as e:
            return json.dumps({"error": str(e), "subdomains": []})


class NVDCveLookupTool(BaseTool):
    name: str = "nvd_cve_lookup"
    description: str = "Queries the NVD (National Vulnerability Database) for CVEs related to a technology. Returns CVEs with CVSS >= 7.0."

    def _run(self, technology: str, version: str = "") -> str:
        try:
            keyword = f"{technology} {version}".strip()
            url = f"https://services.nvd.nist.gov/rest/json/cves/2.0?keywordSearch={keyword}&cvssV3SeverityFilter=HIGH"
            with httpx.Client(timeout=30) as client:
                response = client.get(url, headers={"User-Agent": "BugScout-AI/1.1"})
                if response.status_code == 200:
                    data = response.json()
                    vulnerabilities = data.get("vulnerabilities", [])
                    cves = []
                    for item in vulnerabilities[:10]:
                        cve = item.get("cve", {})
                        metrics = cve.get("metrics", {})
                        cvss_data = metrics.get("cvssMetricV31", metrics.get("cvssMetricV30", [{}]))
                        score = 0.0
                        vector = ""
                        if cvss_data:
                            cvss_score_data = cvss_data[0].get("cvssData", {})
                            score = cvss_score_data.get("baseScore", 0.0)
                            vector = cvss_score_data.get("vectorString", "")
                        if score >= 7.0:
                            descriptions = cve.get("descriptions", [])
                            desc = next((d["value"] for d in descriptions if d.get("lang") == "en"), "")
                            cves.append({
                                "cve_id": cve.get("id", ""),
                                "cvss_score": score,
                                "cvss_vector": vector,
                                "description": desc[:500],
                                "technology": technology,
                            })
                    return json.dumps({"technology": technology, "cves": cves, "count": len(cves)})
                return json.dumps({"error": f"HTTP {response.status_code}", "cves": []})
        except Exception as e:
            return json.dumps({"error": str(e), "cves": []})


class WaybackMachineTool(BaseTool):
    name: str = "wayback_machine_lookup"
    description: str = "Queries the Wayback Machine CDX API to discover historical URLs and endpoints for a domain."

    def _run(self, domain: str, limit: int = 100) -> str:
        try:
            url = f"http://web.archive.org/cdx/search/cdx?url={domain}/*&output=json&limit={limit}&fl=original,statuscode,timestamp&filter=statuscode:200"
            with httpx.Client(timeout=30) as client:
                response = client.get(url)
                if response.status_code == 200:
                    data = response.json()
                    if len(data) > 1:
                        headers_row = data[0]
                        entries = [dict(zip(headers_row, row)) for row in data[1:]]
                        unique_urls = list({e.get("original", "") for e in entries if e.get("original")})
                        return json.dumps({"domain": domain, "historical_urls": unique_urls, "count": len(unique_urls)})
                    return json.dumps({"domain": domain, "historical_urls": [], "count": 0})
                return json.dumps({"error": f"HTTP {response.status_code}", "historical_urls": []})
        except Exception as e:
            return json.dumps({"error": str(e), "historical_urls": []})


class WebSearchTool(BaseTool):
    name: str = "web_search_public"
    description: str = "Performs a web search on public sources to research security techniques, CVEs, write-ups, and advisories relevant to a target stack."

    def _run(self, query: str) -> str:
        try:
            url = f"https://html.duckduckgo.com/html/?q={query}"
            with httpx.Client(timeout=20, follow_redirects=True) as client:
                response = client.get(url, headers={"User-Agent": "Mozilla/5.0"})
                if response.status_code == 200:
                    from html.parser import HTMLParser

                    class ResultParser(HTMLParser):
                        def __init__(self):
                            super().__init__()
                            self.results = []
                            self._in_result = False
                            self._current = {}

                        def handle_starttag(self, tag, attrs):
                            attr_dict = dict(attrs)
                            if tag == "a" and "result__a" in attr_dict.get("class", ""):
                                self._in_result = True
                                self._current = {"url": attr_dict.get("href", "")}

                        def handle_data(self, data):
                            if self._in_result and data.strip():
                                self._current["title"] = data.strip()
                                self.results.append(self._current)
                                self._in_result = False

                    parser = ResultParser()
                    parser.feed(response.text)
                    return json.dumps({"query": query, "results": parser.results[:10]})
                return json.dumps({"query": query, "results": [], "error": f"HTTP {response.status_code}"})
        except Exception as e:
            return json.dumps({"query": query, "results": [], "error": str(e)})
