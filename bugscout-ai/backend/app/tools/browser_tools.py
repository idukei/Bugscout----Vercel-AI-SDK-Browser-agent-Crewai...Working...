from __future__ import annotations
import json
import subprocess
import shutil
from typing import Any
from crewai.tools import BaseTool
from pydantic import Field


def _run_agent_browser(args: list[str], session: str | None = None) -> dict[str, Any]:
    cmd = ["agent-browser"]
    if session:
        cmd += ["--session", session]
    cmd += args
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        if result.returncode != 0:
            return {"error": result.stderr, "output": result.stdout}
        try:
            return json.loads(result.stdout)
        except json.JSONDecodeError:
            return {"output": result.stdout}
    except subprocess.TimeoutExpired:
        return {"error": "agent-browser command timed out"}
    except FileNotFoundError:
        return {"error": "agent-browser not found in PATH", "mock": True, "output": "{}"}


class BrowserSnapshotTool(BaseTool):
    name: str = "browser_snapshot"
    description: str = "Takes an accessibility snapshot of the current browser page. Returns DOM tree with all interactive elements."
    session: str = Field(default="default")

    def _run(self, url: str = "") -> str:
        if url:
            _run_agent_browser(["goto", url], self.session)
        result = _run_agent_browser(["snapshot", "-i"], self.session)
        return json.dumps(result)


class BrowserNavigateTool(BaseTool):
    name: str = "browser_navigate"
    description: str = "Navigates to a URL in the headless browser."
    session: str = Field(default="default")

    def _run(self, url: str) -> str:
        result = _run_agent_browser(["goto", url], self.session)
        return json.dumps(result)


class BrowserEvalTool(BaseTool):
    name: str = "browser_eval"
    description: str = "Evaluates JavaScript in the current browser page context and returns the result as JSON."
    session: str = Field(default="default")

    def _run(self, code: str) -> str:
        result = _run_agent_browser(["eval", code], self.session)
        return json.dumps(result)


class BrowserFillTool(BaseTool):
    name: str = "browser_fill"
    description: str = "Fills a form field identified by selector with a value. Use for injecting payloads."
    session: str = Field(default="default")

    def _run(self, selector: str, value: str) -> str:
        result = _run_agent_browser(["fill", selector, value], self.session)
        return json.dumps(result)


class BrowserClickTool(BaseTool):
    name: str = "browser_click"
    description: str = "Clicks an element identified by selector."
    session: str = Field(default="default")

    def _run(self, selector: str) -> str:
        result = _run_agent_browser(["click", selector], self.session)
        return json.dumps(result)


class BrowserNetworkRequestsTool(BaseTool):
    name: str = "browser_network_requests"
    description: str = "Returns all network requests captured during the current browser session, revealing API endpoints."
    session: str = Field(default="default")

    def _run(self, filter_xhr: bool = True) -> str:
        result = _run_agent_browser(["network", "requests"], self.session)
        return json.dumps(result)


class BrowserNetworkHarTool(BaseTool):
    name: str = "browser_network_har"
    description: str = "Exports the full HAR (HTTP Archive) of network traffic from the current browser session."
    session: str = Field(default="default")

    def _run(self) -> str:
        result = _run_agent_browser(["network", "har"], self.session)
        return json.dumps(result)


class BrowserNetworkRouteTool(BaseTool):
    name: str = "browser_network_route"
    description: str = "Intercepts and modifies HTTP requests matching a URL pattern. Use for parameter tampering."
    session: str = Field(default="default")

    def _run(self, pattern: str, modifications: str) -> str:
        result = _run_agent_browser(["network", "route", pattern, modifications], self.session)
        return json.dumps(result)


class BrowserScreenshotTool(BaseTool):
    name: str = "browser_screenshot"
    description: str = "Takes a full-page screenshot of the current browser page. Returns path to saved image."
    session: str = Field(default="default")
    output_dir: str = Field(default="/tmp/bugscout_screenshots")

    def _run(self, filename: str = "screenshot.png") -> str:
        import os
        os.makedirs(self.output_dir, exist_ok=True)
        output_path = f"{self.output_dir}/{filename}"
        result = _run_agent_browser(["screenshot", "--full", "--output", output_path], self.session)
        return json.dumps({"path": output_path, "result": result})


class BrowserCookiesTool(BaseTool):
    name: str = "browser_cookies"
    description: str = "Extracts all cookies from the current browser session with their security attributes."
    session: str = Field(default="default")

    def _run(self) -> str:
        result = _run_agent_browser(["cookies", "--json"], self.session)
        return json.dumps(result)
