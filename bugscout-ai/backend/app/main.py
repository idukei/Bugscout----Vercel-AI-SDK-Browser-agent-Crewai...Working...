from __future__ import annotations
import asyncio
import json
import logging
import uuid
from contextlib import asynccontextmanager
from typing import Any
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from backend.app.state.bug_hunting_state import BugHuntingState
from backend.app.flow.bug_hunting_flow import BugHuntingFlow

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s — %(message)s")
logger = logging.getLogger(__name__)

mission_store: dict[str, dict[str, Any]] = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("BugScout AI backend starting")
    yield
    logger.info("BugScout AI backend shutting down")


app = FastAPI(
    title="BugScout AI Backend",
    version="1.1.0",
    description="CrewAI-based vulnerability hunting orchestrator",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class MissionRequest(BaseModel):
    target_url: str
    session_id: str | None = None
    scope: list[str] = []
    authorization_confirmed: bool = False
    max_exploit_rounds: int = 3


class MissionResponse(BaseModel):
    session_id: str
    status: str
    message: str


def run_flow_sync(state: BugHuntingState) -> None:
    try:
        flow = BugHuntingFlow()
        flow.state = state
        result = flow.kickoff()
        mission_store[state.session_id]["result"] = result
        mission_store[state.session_id]["status"] = "completed"
        mission_store[state.session_id]["state"] = state.model_dump()
    except Exception as e:
        logger.error(f"Flow error for {state.session_id}: {e}")
        mission_store[state.session_id]["status"] = "error"
        mission_store[state.session_id]["error"] = str(e)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "bugscout-ai-backend", "version": "1.1.0"}


@app.post("/recon", response_model=MissionResponse)
async def launch_recon(request: MissionRequest, background_tasks: BackgroundTasks):
    if not request.authorization_confirmed:
        raise HTTPException(status_code=403, detail="Authorization confirmation required before launching any analysis.")
    session_id = request.session_id or str(uuid.uuid4())
    state = BugHuntingState(
        session_id=session_id,
        target_url=request.target_url,
        scope=request.scope or [request.target_url],
        authorization_confirmed=request.authorization_confirmed,
        max_exploit_rounds=request.max_exploit_rounds,
    )
    mission_store[session_id] = {"status": "running", "state": state.model_dump(), "phase": "recon"}
    background_tasks.add_task(run_flow_sync, state)
    return MissionResponse(session_id=session_id, status="running", message="Mission launched. Recon and Intelligence crews starting in parallel.")


@app.post("/intelligence", response_model=MissionResponse)
async def launch_intelligence(request: MissionRequest, background_tasks: BackgroundTasks):
    if not request.authorization_confirmed:
        raise HTTPException(status_code=403, detail="Authorization confirmation required.")
    session_id = request.session_id or str(uuid.uuid4())
    existing = mission_store.get(session_id)
    if existing:
        return MissionResponse(session_id=session_id, status=existing["status"], message="Mission already running.")
    state = BugHuntingState(
        session_id=session_id,
        target_url=request.target_url,
        scope=request.scope or [request.target_url],
        authorization_confirmed=request.authorization_confirmed,
    )
    mission_store[session_id] = {"status": "running", "state": state.model_dump(), "phase": "intelligence"}
    background_tasks.add_task(run_flow_sync, state)
    return MissionResponse(session_id=session_id, status="running", message="Intelligence crew starting.")


@app.post("/exploit", response_model=MissionResponse)
async def launch_exploit(request: MissionRequest, background_tasks: BackgroundTasks):
    if not request.authorization_confirmed:
        raise HTTPException(status_code=403, detail="Authorization confirmation required.")
    session_id = request.session_id
    if not session_id or session_id not in mission_store:
        raise HTTPException(status_code=404, detail="Session not found. Run /recon first.")
    mission = mission_store[session_id]
    if mission["status"] not in ("completed", "running"):
        raise HTTPException(status_code=400, detail=f"Mission in unexpected state: {mission['status']}")
    return MissionResponse(session_id=session_id, status=mission["status"], message="Exploit phase managed by Flow automatically after recon completion.")


@app.post("/report")
async def get_report(request: MissionRequest):
    session_id = request.session_id
    if not session_id or session_id not in mission_store:
        raise HTTPException(status_code=404, detail="Session not found.")
    mission = mission_store[session_id]
    if mission["status"] == "running":
        return {"status": "running", "message": "Mission still in progress.", "session_id": session_id}
    if mission["status"] == "error":
        return {"status": "error", "error": mission.get("error", "Unknown error"), "session_id": session_id}
    result = mission.get("result", "")
    try:
        return {"status": "completed", "session_id": session_id, "report": json.loads(result) if isinstance(result, str) else result}
    except Exception:
        return {"status": "completed", "session_id": session_id, "report": {"raw": str(result)}}


@app.get("/status/{session_id}")
async def get_status(session_id: str):
    if session_id not in mission_store:
        raise HTTPException(status_code=404, detail="Session not found.")
    mission = mission_store[session_id]
    state_data = mission.get("state", {})
    return {
        "session_id": session_id,
        "status": mission["status"],
        "current_crew": state_data.get("current_crew", ""),
        "recon_complete": state_data.get("recon_complete", False),
        "intelligence_complete": state_data.get("intelligence_complete", False),
        "exploit_complete": state_data.get("exploit_complete", False),
        "exploit_rounds": state_data.get("exploit_rounds", 0),
        "vulnerabilities_count": len(state_data.get("vulnerabilities", [])),
        "technologies": state_data.get("technologies", []),
        "forms_count": len(state_data.get("forms", [])),
        "endpoints_count": len(state_data.get("endpoints", [])),
        "subdomains_count": len(state_data.get("subdomains", [])),
        "error": state_data.get("error", ""),
    }


@app.delete("/session/{session_id}")
async def delete_session(session_id: str):
    if session_id in mission_store:
        del mission_store[session_id]
        return {"message": f"Session {session_id} deleted."}
    raise HTTPException(status_code=404, detail="Session not found.")
