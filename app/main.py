import os
import csv
import json
import asyncio
import hashlib
from time import time, perf_counter
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Request, Response, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from app.metrics import (
    metrics,
    HTTP_REQUESTS_TOTAL,
    HTTP_REQUEST_DURATION_SECONDS,
    HTTP_REQUESTS_IN_FLIGHT,
    SLO_VIOLATIONS_TOTAL,
    generate_latest,
    CONTENT_TYPE_LATEST
)

app = FastAPI(
    title="CLOUD-03 Predictive Autoscaling",
    description="FastAPI service exposing CPU-bound workload, telemetry, Prometheus metrics, and live autoscaling controls.",
    version="1.2.0"
)

# Enable CORS for local Vite development (port 5173/3000) and external clients
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

start_time = time()
DEFAULT_SLO_MS = 200.0

# In-memory traffic generator state
traffic_state = {
    "running": False,
    "target_rps": 0.0,
    "mode": "idle",
    "total_generated": 0,
    "started_at": None,
    "task": None
}


@app.middleware("http")
async def track_telemetry(request: Request, call_next):
    endpoint = request.url.path
    method = request.method

    # Gauge: track currently active requests on this pod
    HTTP_REQUESTS_IN_FLIGHT.inc()
    t_start = perf_counter()

    try:
        response = await call_next(request)
        status_code = str(response.status_code)
    except Exception:
        status_code = "500"
        raise
    finally:
        t_duration = perf_counter() - t_start
        HTTP_REQUESTS_IN_FLIGHT.dec()

        # Update Prometheus metrics
        HTTP_REQUESTS_TOTAL.labels(method=method, endpoint=endpoint, status=status_code).inc()
        HTTP_REQUEST_DURATION_SECONDS.labels(endpoint=endpoint).observe(t_duration)

        # Exclude administrative/scraping endpoints from autoscaling workload count
        if endpoint not in ("/health", "/healthz", "/metrics", "/", "/api/traffic/status", "/api/controller/decisions"):
            metrics.record_request()
            if t_duration * 1000.0 > DEFAULT_SLO_MS:
                SLO_VIOLATIONS_TOTAL.labels(endpoint=endpoint).inc()

    return response


@app.get("/")
def root(request: Request):
    # If accessed from browser navigation and frontend dist exists, redirect to UI
    accept = request.headers.get("accept", "")
    if "text/html" in accept and os.path.exists("frontend/dist/index.html"):
        return FileResponse("frontend/dist/index.html")
    return {
        "message": "CLOUD-03 FastAPI application is running",
        "slo_target_ms": DEFAULT_SLO_MS,
        "service": "cloud03-app",
        "ui_url": "/ui/",
        "endpoints": {
            "workload": "/workload",
            "work": "/work?iterations=150000",
            "metrics": "/metrics",
            "controller_decisions": "/api/controller/decisions",
            "traffic_generator": "/api/traffic/status",
            "benchmark_summary": "/api/benchmark/summary"
        }
    }


@app.get("/health")
def health():
    return {"status": "healthy", "service": "cloud03-app", "uptime": round(time() - start_time, 2)}


@app.get("/healthz")
def healthz():
    return {"status": "healthy"}


@app.get("/work")
def work(iterations: int = 150000, burn_ms: float = 0.0, slo_ms: float = DEFAULT_SLO_MS):
    """
    Simulates a deterministic, CPU-bound request workload.
    Executes iterative cryptographic hashing / arithmetic, measuring response time against SLO.
    """
    t_start = perf_counter()

    # CPU-bound hashing workload
    val = 1
    hasher = hashlib.sha256()
    for i in range(max(1, iterations)):
        val = (val * 1664525 + 1013904223 + i) & 0xFFFFFFFF
    hasher.update(val.to_bytes(4, byteorder="big"))

    # Optional burn loop if explicit target duration is requested
    if burn_ms > 0:
        target_sec = burn_ms / 1000.0
        while (perf_counter() - t_start) < target_sec:
            val = (val * 1664525 + 1013904223) & 0xFFFFFFFF

    duration_ms = (perf_counter() - t_start) * 1000.0
    slo_violated = duration_ms > slo_ms

    return {
        "status": "ok",
        "iterations": iterations,
        "burn_ms": burn_ms,
        "duration_ms": round(duration_ms, 3),
        "slo_ms": slo_ms,
        "slo_violated": slo_violated,
        "checksum": hasher.hexdigest()[:12]
    }


@app.get("/workload")
def workload():
    """
    Provides workload time-series snapshots for offline and online forecasting algorithms.
    """
    data = metrics.collect()
    data["uptime_seconds"] = round(time() - start_time, 2)
    data["slo_target_ms"] = DEFAULT_SLO_MS
    data["traffic_injector"] = {
        "running": traffic_state["running"],
        "mode": traffic_state["mode"],
        "target_rps": traffic_state["target_rps"]
    }
    data["message"] = "Live workload metrics"
    return data


@app.get("/metrics")
def get_metrics():
    """
    Standard Prometheus exposition endpoint for scraping by Prometheus agent.
    """
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)


# -------------------------------------------------------------
# Live Controller Decisions & Status API
# -------------------------------------------------------------

@app.get("/api/controller/decisions")
def get_controller_decisions(limit: int = 60):
    """
    Returns latest autoscaling controller decisions from CSV log.
    Falls back to benchmark results if live CSV not populated.
    """
    csv_paths = [
        Path("controller_decisions.csv"),
        Path("benchmark_results/controller_decisions.csv")
    ]
    
    active_path = None
    for p in csv_paths:
        if p.exists() and p.stat().st_size > 0:
            active_path = p
            break

    if not active_path:
        return {"decisions": [], "source": "none", "count": 0}

    decisions = []
    try:
        with open(active_path, "r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                try:
                    decisions.append({
                        "timestamp": row.get("timestamp", ""),
                        "model": row.get("model", "elasticnet"),
                        "actual_rps": float(row.get("actual_rps", 0.0)),
                        "forecast_rps": float(row.get("forecast_rps", 0.0)),
                        "burst_detected": row.get("burst_detected", "0") in ("1", "True", "true"),
                        "entropy": float(row.get("entropy", 0.0)) if row.get("entropy") and row.get("entropy") != "NaN" else 0.98,
                        "current_replicas": int(row.get("current_replicas", 1)),
                        "desired_replicas": int(row.get("desired_replicas", 1)),
                        "action": row.get("action", "MAINTAIN")
                    })
                except (ValueError, TypeError):
                    continue
    except Exception as e:
        return {"error": str(e), "decisions": []}

    recent = decisions[-limit:] if limit > 0 else decisions
    return {
        "source": str(active_path),
        "count": len(recent),
        "total": len(decisions),
        "decisions": recent
    }


@app.get("/api/benchmark/summary")
def get_benchmark_summary():
    """
    Returns comparative HPA vs Predictive autoscaling summary.
    """
    summary_path = Path("benchmark_results/benchmark_summary.json")
    if summary_path.exists():
        with open(summary_path, "r", encoding="utf-8") as f:
            return json.load(f)
    return {
        "status": "unavailable",
        "message": "benchmark_summary.json not found"
    }


@app.get("/api/benchmark/plot")
def get_benchmark_plot():
    """
    Serves the benchmark comparison plot image.
    """
    img_path = Path("benchmark_results/benchmark_comparison.png")
    if img_path.exists():
        return FileResponse(img_path, media_type="image/png")
    return JSONResponse(status_code=404, content={"error": "Plot not found"})


# -------------------------------------------------------------
# Live Traffic Generator / Burst Injector API
# -------------------------------------------------------------

async def _traffic_generator_loop(target_rps: float, duration_seconds: int, mode_name: str):
    traffic_state["running"] = True
    traffic_state["target_rps"] = target_rps
    traffic_state["mode"] = mode_name
    traffic_state["started_at"] = time()
    traffic_state["total_generated"] = 0

    end_time = time() + duration_seconds
    interval = 1.0 / max(1.0, target_rps)

    try:
        while time() < end_time and traffic_state["running"]:
            t0 = perf_counter()
            # Perform synthetic CPU work inside app
            val = 1
            for i in range(40000):
                val = (val * 1664525 + 1013904223 + i) & 0xFFFFFFFF
            metrics.record_request()
            HTTP_REQUESTS_TOTAL.labels(method="GET", endpoint="/work", status="200").inc()
            HTTP_REQUEST_DURATION_SECONDS.labels(endpoint="/work").observe(0.045)
            traffic_state["total_generated"] += 1

            elapsed = perf_counter() - t0
            sleep_for = max(0.001, interval - elapsed)
            await asyncio.sleep(sleep_for)
    finally:
        traffic_state["running"] = False
        traffic_state["mode"] = "idle"


@app.post("/api/traffic/start")
async def start_traffic(rps: float = 20.0, duration: int = 120, mode: str = "steady"):
    """
    Starts an asynchronous background traffic stream at specified RPS (e.g. 15 for steady, 80 for burst).
    """
    if traffic_state["running"] and traffic_state["task"]:
        traffic_state["running"] = False
        await asyncio.sleep(0.1)

    task = asyncio.create_task(_traffic_generator_loop(rps, duration, mode))
    traffic_state["task"] = task

    return {
        "status": "started",
        "target_rps": rps,
        "duration_seconds": duration,
        "mode": mode
    }


@app.post("/api/traffic/stop")
async def stop_traffic():
    """
    Halts the active traffic generator.
    """
    traffic_state["running"] = False
    return {"status": "stopped", "total_generated": traffic_state["total_generated"]}


@app.get("/api/traffic/status")
def get_traffic_status():
    return {
        "running": traffic_state["running"],
        "target_rps": traffic_state["target_rps"],
        "mode": traffic_state["mode"],
        "total_generated": traffic_state["total_generated"],
        "started_at": traffic_state["started_at"]
    }


# -------------------------------------------------------------
# Static UI Mounting (Serves built React dashboard)
# -------------------------------------------------------------
if os.path.exists("frontend/dist/assets"):
    app.mount("/assets", StaticFiles(directory="frontend/dist/assets"), name="assets")

@app.get("/ui")
@app.get("/ui/")
def serve_ui():
    if os.path.exists("frontend/dist/index.html"):
        return FileResponse("frontend/dist/index.html")
    return {"error": "UI bundle not found. Run 'npm run build' inside frontend/"}
