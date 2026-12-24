"""
CLOUD-03 — Controlled Multi-Stage Burst Load Testing
Generates a repeatable workload: Steady State -> Sudden Spike Burst -> Recovery.
Logs every request latency, status code, and SLO violation (target 200ms) to CSV.
"""

import os
import csv
import time
from datetime import datetime, timezone
from pathlib import Path
from locust import HttpUser, task, between, LoadTestShape, events

# Configuration via environment variables
SLO_MS = float(os.getenv("SLO_MS", "200.0"))
WORK_ITERATIONS = int(os.getenv("WORK_ITERATIONS", "120000"))
LOG_CSV = os.getenv("LOCUST_LOG_CSV", "loadtest_requests.csv")

log_csv_path = Path(LOG_CSV)
log_csv_path.parent.mkdir(parents=True, exist_ok=True)

# Thread-safe / process file initialization
csv_file = None
csv_writer = None


@events.test_start.add_listener
def on_test_start(environment, **kwargs):
    global csv_file, csv_writer
    file_exists = log_csv_path.exists()
    csv_file = open(log_csv_path, "a", newline="", encoding="utf-8")
    csv_writer = csv.writer(csv_file)
    if not file_exists or os.path.getsize(log_csv_path) == 0:
        csv_writer.writerow([
            "timestamp",
            "request_type",
            "name",
            "response_time_ms",
            "status_code",
            "slo_violated"
        ])
    csv_file.flush()


@events.request.add_listener
def on_request(request_type, name, response_time, response_length, exception, context, **kwargs):
    global csv_file, csv_writer
    if csv_writer is None:
        return

    timestamp_str = datetime.now(timezone.utc).isoformat()
    status_code = 500 if exception else 200
    slo_violated = int(response_time > SLO_MS)

    csv_writer.writerow([
        timestamp_str,
        request_type,
        name,
        round(response_time, 2),
        status_code,
        slo_violated
    ])
    csv_file.flush()


@events.test_stop.add_listener
def on_test_stop(environment, **kwargs):
    global csv_file
    if csv_file:
        csv_file.close()


class BurstWorkloadUser(HttpUser):
    # Minimal wait time to maintain tight request pacing
    wait_time = between(0.05, 0.15)

    @task
    def execute_cpu_workload(self):
        self.client.get(
            f"/work?iterations={WORK_ITERATIONS}&slo_ms={SLO_MS}",
            name="/work"
        )


class MultiStageBurstShape(LoadTestShape):
    """
    Multi-stage profile designed to benchmark reactive HPA vs predictive autoscaling:
      Stage 1 (00:00 - 01:00): Steady Baseline (15 users ~ 15-20 RPS, 1 pod capacity)
      Stage 2 (01:00 - 02:30): Sudden Burst Spike (80 users ~ 75-80 RPS, requiring 4-5 pods)
      Stage 3 (02:30 - 03:30): Recovery & Cooldown (15 users, testing scale-down stability)
    """
    stages = [
        {"duration": 60, "users": 15, "spawn_rate": 5},    # Steady Baseline
        {"duration": 150, "users": 80, "spawn_rate": 25},  # Sudden Burst Spike
        {"duration": 210, "users": 15, "spawn_rate": 10},  # Cooldown Recovery
    ]

    def tick(self):
        run_time = self.get_run_time()

        for stage in self.stages:
            if run_time < stage["duration"]:
                return stage["users"], stage["spawn_rate"]

        return None
