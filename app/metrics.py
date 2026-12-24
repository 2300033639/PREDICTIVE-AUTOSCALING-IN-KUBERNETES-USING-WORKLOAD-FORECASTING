from collections import deque
from threading import Lock
from time import time
from prometheus_client import (
    Counter,
    Histogram,
    Gauge,
    generate_latest,
    CONTENT_TYPE_LATEST
)

# --- Application Prometheus Metrics ---
HTTP_REQUESTS_TOTAL = Counter(
    "cloud03_http_requests_total",
    "Total HTTP requests received",
    ["method", "endpoint", "status"]
)

HTTP_REQUEST_DURATION_SECONDS = Histogram(
    "cloud03_http_request_duration_seconds",
    "HTTP request latency in seconds",
    ["endpoint"],
    buckets=[
        0.005, 0.01, 0.025, 0.05, 0.075, 0.1,
        0.15, 0.2, 0.25, 0.35, 0.5, 0.75, 1.0, 2.0, 5.0
    ]
)

HTTP_REQUESTS_IN_FLIGHT = Gauge(
    "cloud03_http_requests_in_flight",
    "Current in-flight HTTP requests handled by this pod"
)

SLO_VIOLATIONS_TOTAL = Counter(
    "cloud03_slo_violations_total",
    "Total requests violating the 200ms SLO target",
    ["endpoint"]
)


class WorkloadMetrics:
    """
    Maintains interval-aggregated request counts (default 10s buckets)
    for compatibility with live_forecast.py, scaling_decision.py, and the dashboard.
    """
    def __init__(self, interval_seconds=10):
        self.interval_seconds = interval_seconds
        self.lock = Lock()

        self.total_requests = 0
        self.interval_requests = 0

        # Align intervals to fixed wall-clock boundaries.
        now = time()
        self.current_bucket = int(now // interval_seconds)
        self.history = deque(maxlen=360)

    def record_request(self):
        now = time()
        bucket = int(now // self.interval_seconds)

        with self.lock:
            self.total_requests += 1
            self._advance_to(bucket)
            self.interval_requests += 1

    def _advance_to(self, bucket):
        while self.current_bucket < bucket:
            self.history.append({
                "timestamp": round(
                    (self.current_bucket + 1) * self.interval_seconds,
                    2
                ),
                "requests": self.interval_requests
            })

            self.current_bucket += 1
            self.interval_requests = 0

    def collect(self):
        now = time()
        bucket = int(now // self.interval_seconds)

        with self.lock:
            self._advance_to(bucket)

            return {
                "total_requests": self.total_requests,
                "current_interval_requests": self.interval_requests,
                "interval_seconds": self.interval_seconds,
                "history": list(self.history)
            }


metrics = WorkloadMetrics(interval_seconds=10)
