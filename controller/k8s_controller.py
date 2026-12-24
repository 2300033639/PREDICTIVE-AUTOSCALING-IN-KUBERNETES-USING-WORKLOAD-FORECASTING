"""
CLOUD-03 — Live Kubernetes Predictive Autoscaling Controller
Periodically polls arrival rate, predicts future workload via ElasticNet or ARIMA,
detects bursts using Normalized Entropy, enforces cooldown, and adjusts Deployment scale.
"""

import os
import sys
import time
import math
import csv
import logging
from collections import deque
from datetime import datetime, timezone
from pathlib import Path
import numpy as np
import requests
from sklearn.linear_model import ElasticNet

try:
    from statsmodels.tsa.arima.model import ARIMA
    ARIMA_AVAILABLE = True
except ImportError:
    ARIMA_AVAILABLE = False

try:
    from kubernetes import client, config
    K8S_AVAILABLE = True
except ImportError:
    K8S_AVAILABLE = False


# Setup structured logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] [%(name)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger("PredictiveController")


class NormalizedEntropyBurstDetector:
    """
    Sliding-window Normalized Entropy burst detection matching detect_bursts.py.
    When a sudden traffic spike concentrates in the latest bucket, entropy drops
    below the historical average (burst flag = True).
    """
    def __init__(self, window_size=10):
        self.k = window_size
        self.historical_entropy_sum = 0.0
        self.historical_entropy_count = 0

    def evaluate(self, window: np.ndarray) -> tuple[float, bool]:
        if len(window) < self.k:
            return float("nan"), False

        recent = np.array(window[-self.k:], dtype=float)
        total = float(np.sum(recent))

        if total <= 0:
            return float("nan"), False

        probabilities = recent[recent > 0] / total
        entropy = -float(np.sum(probabilities * np.log(probabilities)))
        denom = np.log(self.k) if self.k > 1 else 1.0
        current_entropy = float(entropy / denom)

        if self.historical_entropy_count == 0:
            burst_detected = False
        else:
            historical_mean = self.historical_entropy_sum / self.historical_entropy_count
            burst_detected = current_entropy < historical_mean

        self.historical_entropy_sum += current_entropy
        self.historical_entropy_count += 1

        return current_entropy, burst_detected


class WorkloadForecaster:
    """
    Forecasts arrival rate for the next interval using either ElasticNet or ARIMA.
    """
    def __init__(self, model_name: str = "elasticnet", window_size: int = 10):
        self.model_name = model_name.lower().strip()
        self.k = window_size
        if self.model_name not in ("elasticnet", "arima"):
            logger.warning("Unknown model '%s'; falling back to 'elasticnet'", self.model_name)
            self.model_name = "elasticnet"

    def forecast(self, history: deque) -> tuple[float, str]:
        if len(history) < self.k:
            fallback = float(history[-1]) if history else 0.0
            return max(0.0, fallback), f"{self.model_name}_warmup"

        recent = np.array(list(history)[-self.k:], dtype=float)

        # Handle flat zero or constant workload without optimization warnings
        if np.all(recent == recent[0]):
            return max(0.0, float(recent[-1])), f"{self.model_name}_constant"

        if self.model_name == "arima":
            if not ARIMA_AVAILABLE:
                logger.warning("statsmodels not installed; using rolling mean fallback")
                return max(0.0, float(np.mean(recent))), "arima_fallback_mean"
            try:
                # Fit 1st order autoregression ARIMA(1,0,0) with trend
                model = ARIMA(recent, order=(1, 0, 0))
                fitted = model.fit()
                pred = float(fitted.forecast(steps=1)[0])
                return max(0.0, pred), "arima"
            except Exception as e:
                logger.warning("ARIMA fitting error: %s; using rolling mean fallback", e)
                return max(0.0, float(np.mean(recent))), "arima_fallback_mean"

        # Default: ElasticNet matching forecast_workload.py
        try:
            X = recent[:-1].reshape(-1, 1)
            y = recent[1:]
            model = ElasticNet(alpha=0.1, l1_ratio=0.5, max_iter=10000)
            model.fit(X, y)
            pred = float(model.predict(np.array([[recent[-1]]]))[0])
            return max(0.0, pred), "elasticnet"
        except Exception as e:
            logger.warning("ElasticNet fitting error: %s; using rolling mean", e)
            return max(0.0, float(np.mean(recent))), "elasticnet_fallback_mean"


class KubernetesScaler:
    """
    Handles Kubernetes API authentication and Deployment scale patching.
    Supports dry-run and local fallbacks for development.
    """
    def __init__(self, deployment_name: str, namespace: str, dry_run: bool = False):
        self.deployment_name = deployment_name
        self.namespace = namespace
        self.dry_run = dry_run
        self.apps_v1 = None
        self._mock_replicas = 1

        if self.dry_run:
            logger.info("Running in DRY_RUN mode. Kubernetes cluster calls will be simulated.")
            return

        if not K8S_AVAILABLE:
            logger.warning("kubernetes Python SDK not installed. Falling back to DRY_RUN mode.")
            self.dry_run = True
            return

        try:
            config.load_incluster_config()
            self.apps_v1 = client.AppsV1Api()
            logger.info("Loaded in-cluster Kubernetes configuration.")
        except Exception as in_cluster_err:
            try:
                config.load_kube_config()
                self.apps_v1 = client.AppsV1Api()
                logger.info("Loaded local kubeconfig.")
            except Exception as kube_err:
                logger.warning(
                    "Could not load in-cluster or kubeconfig (%s / %s). Running in DRY_RUN mode.",
                    in_cluster_err, kube_err
                )
                self.dry_run = True

    def get_replicas(self) -> int:
        if self.dry_run or not self.apps_v1:
            return self._mock_replicas
        try:
            scale = self.apps_v1.read_namespaced_deployment_scale(
                name=self.deployment_name,
                namespace=self.namespace
            )
            return int(scale.spec.replicas or 1)
        except Exception as e:
            logger.error("Failed to read deployment replicas: %s", e)
            return self._mock_replicas

    def patch_scale(self, desired_replicas: int) -> bool:
        if self.dry_run or not self.apps_v1:
            self._mock_replicas = desired_replicas
            logger.info("[DRY_RUN] Simulating scale patch to %d replicas", desired_replicas)
            return True
        try:
            body = {"spec": {"replicas": desired_replicas}}
            self.apps_v1.patch_namespaced_deployment_scale(
                name=self.deployment_name,
                namespace=self.namespace,
                body=body
            )
            logger.info("Successfully patched Deployment %s scale to %d", self.deployment_name, desired_replicas)
            return True
        except Exception as e:
            logger.error("Failed to patch deployment scale to %d: %s", desired_replicas, e)
            return False


class MetricsCollector:
    """
    Polls request rate from Prometheus or directly from the application's /workload endpoint.
    """
    def __init__(self, mode: str, prometheus_url: str, app_url: str, interval_sec: int):
        self.mode = mode.lower().strip()
        self.prometheus_url = prometheus_url.rstrip("/")
        self.app_url = app_url.rstrip("/")
        self.interval_sec = interval_sec
        self.last_total_requests = None
        self.last_poll_time = None

    def fetch_actual_rps(self) -> float:
        # Try Prometheus first if configured
        if self.mode in ("prometheus", "auto"):
            rps = self._fetch_from_prometheus()
            if rps is not None:
                return rps
            if self.mode == "prometheus":
                logger.warning("Prometheus query failed and mode is strict prometheus.")
                return 0.0

        # Fallback to direct application workload endpoint
        return self._fetch_from_app()

    def _fetch_from_prometheus(self) -> float | None:
        try:
            # Query non-administrative HTTP request arrival rate over the last 30s
            query = f'sum(rate(cloud03_http_requests_total{{endpoint!~"/health.*|/metrics|/"}}[{self.interval_sec * 2}s]))'
            url = f"{self.prometheus_url}/api/v1/query"
            resp = requests.get(url, params={"query": query}, timeout=3)
            if resp.status_code == 200:
                data = resp.json()
                results = data.get("data", {}).get("result", [])
                if results and len(results) > 0:
                    val = float(results[0]["value"][1])
                    return max(0.0, val)
                # If metric exists but has 0 traffic
                return 0.0
        except Exception as e:
            logger.debug("Prometheus poll unsuccessful: %s", e)
        return None

    def _fetch_from_app(self) -> float:
        now = time.time()
        candidates = [self.app_url]
        for fb in ["http://127.0.0.1:8000", "http://localhost:8000"]:
            if fb not in candidates:
                candidates.append(fb)

        for url in candidates:
            try:
                resp = requests.get(f"{url}/workload", timeout=2)
                if resp.status_code == 200:
                    data = resp.json()
                    total = float(data.get("total_requests", 0))

                    if self.last_total_requests is not None and self.last_poll_time is not None:
                        delta_req = max(0.0, total - self.last_total_requests)
                        delta_t = max(0.001, now - self.last_poll_time)
                        rps = delta_req / delta_t
                    else:
                        curr_interval = float(data.get("current_interval_requests", 0))
                        interval_s = float(data.get("interval_seconds", self.interval_sec))
                        rps = curr_interval / max(1.0, interval_s)

                    self.last_total_requests = total
                    self.last_poll_time = now
                    self.app_url = url
                    return round(rps, 2)
            except Exception as e:
                logger.debug("Workload poll failed for %s: %s", url, e)

        self.last_poll_time = now
        return 0.0


class PredictiveAutoscalingController:
    """
    Main controller loop implementing:
    Arrival Rate Polling -> Load Forecasting -> Burst Detection -> Replica Sizing -> Cooldown -> Patching
    """
    def __init__(self):
        # Configuration from environment variables
        self.deployment_name = os.getenv("DEPLOYMENT_NAME", "cloud03-app")
        self.namespace = os.getenv("NAMESPACE", "default")
        self.interval_sec = int(os.getenv("INTERVAL_SEC", "10"))
        self.window_size = int(os.getenv("WINDOW_SIZE", "10"))
        self.forecast_model = os.getenv("FORECAST_MODEL", "elasticnet")
        self.target_rps_per_pod = float(os.getenv("TARGET_RPS_PER_POD", "20.0"))
        self.safety_buffer = int(os.getenv("SAFETY_BUFFER", "1"))
        self.min_replicas = int(os.getenv("MIN_REPLICAS", "1"))
        self.max_replicas = int(os.getenv("MAX_REPLICAS", "6"))
        self.cooldown_down_steps = int(os.getenv("COOLDOWN_DOWN_STEPS", "3"))
        self.metrics_source = os.getenv("METRICS_SOURCE", "auto")
        self.prometheus_url = os.getenv("PROMETHEUS_URL", "http://prometheus:9090")
        self.app_url = os.getenv("APP_URL", "http://cloud03-app:8000")
        self.dry_run = os.getenv("DRY_RUN", "false").lower() in ("true", "1", "yes")

        log_csv = os.getenv("LOG_CSV_PATH", "controller_decisions.csv")
        self.log_csv_path = Path(log_csv)
        self.log_csv_path.parent.mkdir(parents=True, exist_ok=True)

        # Components
        self.collector = MetricsCollector(
            self.metrics_source, self.prometheus_url, self.app_url, self.interval_sec
        )
        self.forecaster = WorkloadForecaster(self.forecast_model, self.window_size)
        self.detector = NormalizedEntropyBurstDetector(self.window_size)
        self.scaler = KubernetesScaler(self.deployment_name, self.namespace, self.dry_run)

        # State tracking
        self.workload_history = deque(maxlen=360)
        self.cooldown_counter = 0

        self._init_csv()

    def _init_csv(self):
        file_exists = self.log_csv_path.exists()
        with open(self.log_csv_path, "a", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            if not file_exists or os.path.getsize(self.log_csv_path) == 0:
                writer.writerow([
                    "timestamp",
                    "model",
                    "actual_rps",
                    "forecast_rps",
                    "burst_detected",
                    "entropy",
                    "current_replicas",
                    "desired_replicas",
                    "action"
                ])

    def calculate_desired_replicas(self, forecast_rps: float, burst_detected: bool) -> int:
        demand = max(0.0, float(forecast_rps))
        demand_replicas = math.ceil(demand / max(0.1, self.target_rps_per_pod))
        base_desired = max(self.min_replicas, demand_replicas)

        if burst_detected:
            base_desired += self.safety_buffer

        return min(self.max_replicas, base_desired)

    def step(self):
        timestamp_str = datetime.now(timezone.utc).isoformat()
        actual_rps = self.collector.fetch_actual_rps()
        self.workload_history.append(actual_rps)

        forecast_rps, active_model = self.forecaster.forecast(self.workload_history)
        entropy, burst_detected = self.detector.evaluate(np.array(self.workload_history))

        current_replicas = self.scaler.get_replicas()
        desired_replicas = self.calculate_desired_replicas(forecast_rps, burst_detected)

        # Cooldown & oscillation prevention
        action = "MAINTAIN"
        final_replicas = current_replicas

        if desired_replicas > current_replicas:
            action = "SCALE_UP"
            final_replicas = desired_replicas
            self.cooldown_counter = self.cooldown_down_steps
            self.scaler.patch_scale(final_replicas)
        elif desired_replicas < current_replicas:
            if self.cooldown_counter > 0:
                action = "COOLDOWN_HOLD"
                final_replicas = current_replicas
                self.cooldown_counter -= 1
            else:
                action = "SCALE_DOWN"
                final_replicas = desired_replicas
                self.cooldown_counter = self.cooldown_down_steps
                self.scaler.patch_scale(final_replicas)
        else:
            action = "MAINTAIN"
            final_replicas = current_replicas
            if self.cooldown_counter > 0:
                self.cooldown_counter -= 1

        entropy_display = f"{entropy:.3f}" if not math.isnan(entropy) else "NaN"
        logger.info(
            "[%s] Model: %s | Actual: %.2f RPS | Forecast: %.2f RPS | Burst: %s (H=%s) | "
            "Replicas: %d -> %d | Action: %s (cooldown=%d)",
            timestamp_str, active_model, actual_rps, forecast_rps,
            burst_detected, entropy_display, current_replicas, final_replicas,
            action, self.cooldown_counter
        )

        with open(self.log_csv_path, "a", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow([
                timestamp_str,
                active_model,
                round(actual_rps, 3),
                round(forecast_rps, 3),
                int(burst_detected),
                round(entropy, 4) if not math.isnan(entropy) else "",
                current_replicas,
                final_replicas,
                action
            ])

    def run(self):
        logger.info("Starting CLOUD-03 Predictive Controller Loop")
        logger.info("Target: %s/%s | Interval: %ds | Model: %s | Target Capacity: %.1f RPS/pod",
                    self.namespace, self.deployment_name, self.interval_sec,
                    self.forecast_model, self.target_rps_per_pod)
        logger.info("Replicas [Min: %d, Max: %d] | Safety Buffer: +%d | Cooldown: %d steps",
                    self.min_replicas, self.max_replicas, self.safety_buffer, self.cooldown_down_steps)

        while True:
            t0 = time.time()
            try:
                self.step()
            except Exception as e:
                logger.error("Error during controller control step: %s", e, exc_info=True)

            elapsed = time.time() - t0
            sleep_time = max(0.5, self.interval_sec - elapsed)
            time.sleep(sleep_time)


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="CLOUD-03 Predictive Autoscaling Controller")
    parser.add_argument("--model", type=str, choices=["elasticnet", "arima"], help="Forecasting algorithm")
    parser.add_argument("--interval", type=int, help="Evaluation interval in seconds")
    parser.add_argument("--dry-run", action="store_true", help="Simulate scaling actions without active cluster")
    parser.add_argument("--app-url", type=str, help="Application endpoint URL (default: http://127.0.0.1:8000)")
    args = parser.parse_args()

    if args.model:
        os.environ["FORECAST_MODEL"] = args.model
    if args.interval:
        os.environ["INTERVAL_SEC"] = str(args.interval)
    if args.dry_run:
        os.environ["DRY_RUN"] = "true"
    if args.app_url:
        os.environ["APP_URL"] = args.app_url

    controller = PredictiveAutoscalingController()
    controller.run()
