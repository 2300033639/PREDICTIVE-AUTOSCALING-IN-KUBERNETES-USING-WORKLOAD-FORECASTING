# CLOUD-03 — Predictive Autoscaling with Load Forecasting (200 ms SLO Target)
## Senior Cloud Engineering & Kubernetes Minikube Runbook

This repository implements the end-to-end prototype for **CLOUD-03: Predictive Autoscaling using Online Load Forecasting and Normalized Entropy Burst Detection**, engineered specifically for Kubernetes clusters (Minikube on Windows 11) targeting a strict **200 ms response-time SLO**.

---

### Project Architecture & Implementation Classification

In accordance with strict academic and engineering standards, the project components are categorized as follows:

```
+----------------------------------------------------------------------------------------------------+
|                                     CLOUD-03 SYSTEM ARCHITECTURE                                   |
|                                                                                                    |
|  [ Traffic Generator ]                                                                             |
|      (Locust 3-Stage: Steady 15 RPS -> Burst 80 RPS -> Cooldown)                                   |
|               |                                                                                    |
|               v                                                                                    |
|  [ cloud03-app:8000 Pods ] <-------+                                                               |
|      - /work (CPU SHA-256 loop)    |                                                               |
|      - /metrics (Prometheus)       | (Scale patch: replicas 1 -> 5)                                |
|      - /workload (Time-series)     |                                                               |
|               |                    |                                                               |
|               v                    |                                                               |
|  [ Prometheus Agent:9090 ]         |                                                               |
|      (Scrapes every 5s)            |                                                               |
|               |                    |                                                               |
|               v                    |                                                               |
|  [ cloud03-controller Pod ] -------+                                                               |
|      1. Polls cluster arrival rate every 10s (INTERVAL_SEC)                                        |
|      2. Rolling Window K=10                                                                        |
|      3. Selectable Model: ElasticNet (alpha=0.1) OR statsmodels ARIMA(1,0,0)                       |
|      4. Normalized Entropy Burst Detection (H < H_hist => Burst +1 Safety Buffer)                  |
|      5. Sizing: ceil(Forecast_RPS / 20.0) + Buffer                                                 |
|      6. Anti-Oscillation Cooldown: 30s delay on scale-down                                         |
|      7. Patches apps/v1 Deployment scale via Kubernetes API                                        |
+----------------------------------------------------------------------------------------------------+
```

#### (a) Already Implemented & Verified Offline ML Components
* `process_workload.py`: Parses raw ClarkNet HTTP traces into 10-second request buckets (`clarknet_workload_10s.csv`).
* `detect_bursts.py`: Offline sliding-window Normalized Entropy algorithm with incremental historical mean tracking.
* `live_forecast.py` & `controller/k8s_controller.py`: Rolling $K=10$ ElasticNet regression (and optional ARIMA) workload forecasting.
* `scaling_decision.py`: Offline decision rule mapping forecast and burst candidates to pod capacity ($20\text{ req/pod}$).
* `plot_workload.py` & `plot_forecast.py`: Trace visualization scripts.
* `dataset/`: Contains benchmark CSVs (`clarknet_workload_10s.csv`, `clarknet_burst_results.csv`, `clarknet_forecast_results.csv`, `scaling_decision_results.csv`).

#### (b) Newly Implemented Live Kubernetes Prototype
* `app/main.py` & `app/metrics.py`: Production-grade FastAPI service exposing:
  * `/healthz` & `/health`: Liveness and readiness endpoints.
  * `/work`: Configurable CPU-bound cryptographic loop measuring execution latency against `slo_ms=200.0`.
  * `/workload`: Time-series telemetry endpoint.
  * `/metrics`: Prometheus exposition endpoint with `cloud03_http_requests_total`, `cloud03_http_request_duration_seconds` (histogram with explicit 200 ms bucket), `cloud03_http_requests_in_flight` (gauge), and `cloud03_slo_violations_total`.
* `controller/k8s_controller.py` & `Dockerfile.controller`:
  * Online polling of arrival rates via Prometheus PromQL or direct application telemetry.
  * Selectable model (`FORECAST_MODEL=elasticnet` or `FORECAST_MODEL=arima`).
  * Live Normalized Entropy computation with online historical mean tracking.
  * Proactive scaling rule with burst safety buffer (`+1`) and scale-down cooldown hold (prevents flapping).
  * Direct Deployment scale patching via Kubernetes Python API (`AppsV1Api`).
  * Structured CSV logging (`timestamp`, `model`, `actual_rps`, `forecast_rps`, `burst_detected`, `entropy`, `current_replicas`, `desired_replicas`, `action`).
* `k8s/`:
  * `app-deployment.yaml`: Deployment & ClusterIP Service with CPU limits (`500m`), requests (`100m`), and probes.
  * `rbac.yaml`: ServiceAccount, Role, and RoleBinding granting controller permissions on `deployments/scale`.
  * `controller-deployment.yaml`: Controller deployment running with in-cluster RBAC.
  * `hpa-baseline.yaml`: Standard Kubernetes `autoscaling/v2` HPA (CPU utilization target $60\%$, min 1, max 6).
  * `monitoring.yaml`: Lightweight Prometheus and Grafana deployments pre-configured to scrape `cloud03-app`.
* `loadtest/locustfile.py` & `loadtest/run_benchmark.py`:
  * Repeatable 3-stage burst profile (Steady $15\text{ RPS} \to \text{Sudden } 80\text{ RPS} \to \text{Recovery}$).
  * End-to-end benchmark orchestrator recording request latency, cluster top metrics, scaling delay, SLO violations, and generating publication-ready comparison plots (`benchmark_comparison.png`).

#### (c) Future Production Extensions (Roadmap)
* Custom Metrics API Adapter (Prometheus Adapter / KEDA) registering custom predictive metrics directly into Kubernetes API.
* Multi-Cluster federation and spot-instance predictive evacuation.

---

### Prerequisites on Windows 11

Ensure the following tools are installed and present in your system PATH:
1. **Docker Desktop**: With WSL 2 backend enabled and running.
2. **Minikube**: `minikube version >= v1.32.0`
3. **kubectl**: `kubectl version --client`
4. **PowerShell 7** or Windows PowerShell 5.1

---

### Step-by-Step PowerShell Runbook

All commands are to be executed from the repository root: `C:\Predictive-Autoscaling`.

#### Step 1: Start Minikube & Enable Metrics-Server
Start a dedicated Minikube cluster with sufficient resources for concurrent pods, Prometheus, and Grafana:

```powershell
# Start Minikube with the Docker driver
minikube start --driver=docker --cpus=4 --memory=6144

# Enable metrics-server (required for kubectl top and HPA CPU evaluation)
minikube addons enable metrics-server

# Verify cluster node status and metrics-server readiness
kubectl get nodes
kubectl top nodes
```

#### Step 2: Configure PowerShell to Point to Minikube's Docker Daemon
To build container images directly inside Minikube's Docker daemon without pushing to an external registry:

```powershell
# Point local Docker CLI to Minikube's internal Docker environment
& minikube -p minikube docker-env --shell powershell | Invoke-Expression

# Verify connection (should list minikube containers)
docker ps
```

#### Step 3: Build Container Images Inside Minikube
Build the application image and the predictive controller image locally:

```powershell
# 1. Build the FastAPI service image
docker build -t cloud03-app:latest -f Dockerfile .

# 2. Build the live Predictive Controller image
docker build -t cloud03-controller:latest -f Dockerfile.controller .

# Verify both images are available locally
docker images | Select-String "cloud03"
```

#### Step 4: Deploy Application and Monitoring Stack
Deploy the core FastAPI workload service and the Prometheus/Grafana stack:

```powershell
# Deploy application and Service
kubectl apply -f k8s/app-deployment.yaml

# Deploy Prometheus and Grafana
kubectl apply -f k8s/monitoring.yaml

# Wait until all pods reach Running status
kubectl get pods -w
```

#### Step 5: Start Port-Forwarding (Open in Separate PowerShell Terminals)
For local testing and Locust load generation, forward the required service ports:

**Terminal 1 — Application (Port 8000):**
```powershell
kubectl port-forward service/cloud03-app 8000:8000
```

**Terminal 2 — Prometheus (Port 9090):**
```powershell
kubectl port-forward service/prometheus 9090:9090
```

**Terminal 3 — Grafana (Port 3000):**
```powershell
kubectl port-forward service/grafana 3000:3000
# Login: admin / admin (anonymous access also enabled)
```

Test application connectivity from another PowerShell window:
```powershell
curl.exe http://localhost:8000/healthz
curl.exe "http://localhost:8000/work?iterations=100000"
```

---

### Running the Comparative Autoscaling Experiments

The automated benchmark suite orchestrates repeatable, multi-stage burst tests against the 200 ms SLO.

#### Option A: Run Full Live Comparative Benchmark (`--mode compare`)
This command executes the identical 210-second burst workload first against reactive HPA, then against the predictive controller, records cluster telemetry every 3 seconds, and generates side-by-side analysis and plots:

```powershell
.\.venv\Scripts\python.exe loadtest/run_benchmark.py --mode compare --target-url http://localhost:8000 --duration 210 --output-dir benchmark_results
```

#### Option B: Run Individual Experiment Modes

**1. Reactive HPA Baseline:**
```powershell
.\.venv\Scripts\python.exe loadtest/run_benchmark.py --mode hpa --target-url http://localhost:8000 --duration 210 --output-dir benchmark_results
```

**2. Predictive Controller (ElasticNet or ARIMA):**
To change the active forecasting algorithm, edit `FORECAST_MODEL` in `k8s/controller-deployment.yaml` (`elasticnet` or `arima`), apply it, and run:
```powershell
.\.venv\Scripts\python.exe loadtest/run_benchmark.py --mode predictive --target-url http://localhost:8000 --duration 210 --output-dir benchmark_results
```

#### Option C: Verification & Demonstration Mode (Without Active Cluster)
If running on a development machine without an active Minikube instance, verify the complete analysis and plotting pipeline using verified synthetic telemetry:

```powershell
.\.venv\Scripts\python.exe loadtest/run_benchmark.py --mode demo --output-dir benchmark_results
```

---

### Retrieving Logs & Artifacts

After the live benchmark finishes:

```powershell
# 1. Copy the detailed step-by-step decision log from the controller pod
$CTRL_POD = (kubectl get pods -l app=cloud03-controller -o jsonpath="{.items[0].metadata.name}")
kubectl cp "${CTRL_POD}:/logs/controller_decisions.csv" ./benchmark_results/controller_decisions.csv

# 2. View live controller streaming logs
kubectl logs -l app=cloud03-controller --tail=100 -f

# 3. View the generated evaluation results
Get-Content ./benchmark_results/benchmark_summary.json
Start-Process ./benchmark_results/benchmark_comparison.png
```

---

### Key Configuration Reference

| Environment Variable | Default | Purpose |
|---|---|---|
| `FORECAST_MODEL` | `elasticnet` | Model to use (`elasticnet` or `arima`) |
| `INTERVAL_SEC` | `10` | Frequency of controller scaling evaluation loop (seconds) |
| `WINDOW_SIZE` / `K` | `10` | Historical window length for forecasting and entropy |
| `TARGET_RPS_PER_POD` | `20.0` | Calibrated per-pod capacity to sustain $<200\text{ ms}$ latency |
| `SAFETY_BUFFER` | `1` | Additional pod replica added when entropy indicates a burst |
| `MIN_REPLICAS` | `1` | Minimum allowed deployment replicas |
| `MAX_REPLICAS` | `6` | Maximum allowed deployment replicas |
| `COOLDOWN_DOWN_STEPS` | `3` | Steps to hold before scaling down ($3 \times 10\text{s} = 30\text{s}$ stabilization) |
| `METRICS_SOURCE` | `auto` | Query Prometheus first, fallback to direct app `/workload` |
| `SLO_MS` | `200.0` | Target service level objective threshold (ms) |

---

### Tear Down Cluster

```powershell
minikube stop
minikube delete
```
