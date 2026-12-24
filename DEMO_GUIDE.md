# CLOUD-03 — Predictive Autoscaling: Viva & Project Demonstration Guide

This runbook gives you a complete, step-by-step presentation script, architecture overview, and viva defense guide for your **CLOUD-03: Predictive Autoscaling with Load Forecasting (200 ms SLO Target)** project presentation.

---

## 1. Quick Launch Instructions (Tomorrow Morning)

You have two convenient ways to demonstrate the project:

### Option A: Local Native Launcher (Recommended — Fastest & Zero Setup)
1. Double-click `start_demo.bat` (or run `.\start_demo.ps1` in PowerShell).
2. It automatically starts:
   * **FastAPI Backend** on `http://127.0.0.1:8000`
   * **Predictive Controller** in live evaluation loop
   * **React Dashboard UI** on `http://localhost:5173`
   * Opens your browser automatically to the dashboard!
3. To stop all services after the demo, run `stop_demo.bat`.

### Option B: Docker Compose Multi-Container Stack
If Docker Desktop is running on your machine:
```bash
docker compose up --build -d
```
* **Frontend UI:** `http://localhost:3000`
* **FastAPI Backend:** `http://localhost:8000`
* **Prometheus:** `http://localhost:9090`

---

## 2. 3-Minute Live Project Demonstration Script

Follow this sequence when presenting to your evaluators/professors:

### Minute 1: The Problem & Architecture (Overview Screen)
* **What to say:**
  > *"Traditional cloud autoscalers, like the Kubernetes Horizontal Pod Autoscaler (HPA), are purely reactive. They rely on CPU or memory usage thresholds. By the time CPU exceeds 60%, requests are already queuing, causing significant response-time degradation and SLA/SLO violations.*
  > 
  > *Our project, CLOUD-03, implements a proactive, predictive autoscaling architecture. We combine Online ElasticNet Load Forecasting with Shannon Normalized Entropy Burst Detection to predict arrival rates and scale pods BEFORE latency spikes violate our strict 200 ms SLO."*
* **What to show on screen:**
  1. Open the **Dashboard Overview**.
  2. Point out the top 4 metric cards: **Current Requests**, **Predicted Requests (ElasticNet K=10)**, **Burst Detection Status**, and **Desired Replicas**.
  3. Click **Play Simulation** to show how the workload curve (cyan) is mirrored ahead of time by the prediction line (indigo).

---

### Minute 2: The Core Innovation — Shannon Normalized Entropy (Burst Tab)
* **What to say:**
  > *"Load forecasting alone is not enough, because sudden flash-crowd bursts cannot be anticipated purely by historical trends. That is why we developed a sliding-window Normalized Entropy burst detector.*
  > 
  > *Under normal uniform traffic dispersion, Shannon entropy is near maximum ($H_n \approx 1.0$). When a traffic spike hits, requests concentrate heavily into 1 or 2 intervals, causing entropy to drop sharply below the historical running mean. When this drop is detected, the controller proactively injects a +1 pod safety buffer."*
* **What to show on screen:**
  1. Click **Burst Detection** in the sidebar.
  2. Show the **Normalized Entropy Time Series ($H_n$)** chart.
  3. Point out where the amber line dips below the cyan dashed historical baseline and amber markers flag **Burst Candidate**.
  4. Point to the mathematical formulation card on the left.

---

### Minute 3: Real-Time Sizing, Live Traffic Injection & Empirical Benchmark
* **What to say:**
  > *"Every 10 seconds, the controller computes the required capacity:*
  > $$\text{Replicas} = \left\lceil \frac{\text{Demand}}{20\text{ req/pod}} \right\rceil + \text{BurstBuffer}$$
  > *To prevent rapid scaling oscillation (flapping), we enforce a 30-second cooldown hold on scale-down.*
  > 
  > *Let me demonstrate this live."*
* **What to show on screen:**
  1. Switch to **Live Backend Mode** in the top navigation bar.
  2. Click **⚡ Spike Burst (80 RPS)** in the top bar.
  3. Watch the live request counter surge, the controller detect the burst, and the replicas scale from 1 pod up to 5 pods in real time!
  4. Switch to **Benchmark Evaluation** tab in the sidebar.
  5. Show the side-by-side comparison between reactive HPA and our predictive autoscaler:
     * **SLO Violations:** Dropped from **41.98% down to 5.61%** (an **86.6% reduction**!).
     * **Average Latency:** Reduced from **161.1 ms down to 62.44 ms** (**61.2% faster**).
     * **Scaling Delay:** Dropped from **40.0s down to 10.0s** (**4x faster scaling response**).
     * **P95 Latency:** Kept strictly contained at **204 ms**, whereas HPA exploded to **379 ms**.

---

## 3. Mathematical Foundations (Cheat Sheet)

### 1. Shannon Normalized Entropy
$$\begin{aligned}
p_i &= \frac{w_i}{\sum_{j=1}^K w_j} \quad \text{for } i \in [1..K] \\
H &= -\sum_{i=1}^K p_i \ln(p_i) \\
H_n &= \frac{H}{\ln(K)} \in [0.0, 1.0] \\
\text{Burst Flag} &= (H_n < H_{\text{hist\_mean}})
\end{aligned}$$
* $K=10$ intervals ($100\text{ seconds}$ sliding observation window).
* $H_n \to 1.0$: maximum disorder (traffic evenly distributed across window).
* $H_n \ll 1.0$: traffic concentrated in 1 or 2 recent intervals (spike!).

### 2. ElasticNet Workload Forecasting
$$\min_{w} \frac{1}{2n} \|y - Xw\|_2^2 + \alpha \rho \|w\|_1 + \frac{\alpha(1-\rho)}{2} \|w\|_2^2$$
* Combines $L_1$ (Lasso: feature selection) and $L_2$ (Ridge: coefficient shrinkage).
* Configured with $\alpha=0.1, \rho=0.5, \text{max\_iter}=10000$.

### 3. Replica Allocation Rule
$$\text{Replicas} = \min\left(M_{\max}, \max\left(M_{\min}, \left\lceil \frac{\text{Forecast\_RPS}}{20.0} \right\rceil + (\text{Burst} ? 1 : 0)\right)\right)$$

---

## 4. Top 6 Viva Defense Questions & Winning Answers

### Q1: Why not just use Kubernetes Horizontal Pod Autoscaler (HPA) with CPU target?
**Answer:**
> Standard HPA is strictly reactive. HPA queries metrics-server every 15–30 seconds. Metrics-server aggregates CPU usage over a scraping window. By the time CPU crosses the 60% threshold, the cluster is already congested, requests are queued, and the 200 ms SLO is violated for 40+ seconds. Our predictive controller forecasts the traffic $t+1$ steps ahead and provisions the pod BEFORE the requests arrive.

### Q2: Why did you choose ElasticNet over deep learning models like LSTM or Transformers?
**Answer:**
> For an online autoscaling loop operating with tight 10-second control cycles, model inference and retraining latency must be on the order of milliseconds, with minimal CPU overhead. ElasticNet fits in less than 3 milliseconds on CPU, requires zero GPU resources, prevents overfitting through combined $L_1$ and $L_2$ regularization, and achieves a Mean Absolute Error (MAE) of only 2.8 RPS on the ClarkNet workload. We also implemented ARIMA(1,0,0) as an alternative statistical model.

### Q3: What is the purpose of the 30-second cooldown hold?
**Answer:**
> Autoscaling systems suffer from "flapping" or high-frequency oscillation, where a sudden dip in traffic triggers scale-down, immediately followed by another spike causing re-provisioning. Since pod startup has a container initialization cost (pull, readiness probe ~ 10-15s), premature scale-down severely degrades stability. Our anti-oscillation cooldown counter holds replicas for 3 evaluation cycles ($3 \times 10\text{s} = 30\text{s}$) before releasing capacity.

### Q4: How did you benchmark the system?
**Answer:**
> We designed a repeatable 3-stage burst workload in Locust:
> 1. Stage 1 (0 to 60s): Steady baseline at 15 RPS.
> 2. Stage 2 (60 to 150s): Sudden traffic spike to 80 RPS (requiring 4–5 pods).
> 3. Stage 3 (150 to 210s): Recovery & cooldown back to 15 RPS.
> We executed this identical load against both the reactive HPA baseline and our predictive autoscaler, recording telemetry every 3 seconds to measure SLO violations, response times, and replica transition delay.

### Q5: What is the SLO and what were your benchmark results?
**Answer:**
> Our target Service Level Objective is a strict 200 ms HTTP response time on a CPU-bound cryptographic workload. Under reactive HPA, 41.98% of requests violated the SLO because of a 40-second scaling lag. Under our predictive autoscaler, violations dropped to just 5.61% (an 86.6% reduction), average latency dropped from 161 ms to 62 ms, and scaling delay was cut to 10 seconds.

### Q6: How does the system handle real Kubernetes clusters?
**Answer:**
> The controller communicates directly with the Kubernetes API (`AppsV1Api.patch_namespaced_deployment_scale`) using in-cluster ServiceAccount RBAC credentials or local kubeconfig. When running outside Kubernetes or during a local demo, it gracefully falls back to standalone dry-run simulation mode, maintaining complete architectural consistency.

---

## 5. Summary of Project Files & Structure

| File / Folder | Purpose |
|---|---|
| `start_demo.bat` | One-click launcher for FastAPI backend, controller, and UI |
| `stop_demo.bat` | Cleans up and stops all background demo processes |
| `start_docker.bat` | Docker Compose launcher for all 4 containers |
| `docker-compose.yml` | Multi-container stack (App, Controller, UI, Prometheus) |
| `Dockerfile` | FastAPI workload application container image |
| `Dockerfile.controller` | Predictive Autoscaling Controller container image |
| `Dockerfile.frontend` | Nginx + React Dashboard production container image |
| `app/main.py` | FastAPI application exposing `/work`, `/workload`, `/metrics`, and `/api/` |
| `controller/k8s_controller.py` | Online ElasticNet/ARIMA forecasting & Entropy burst detection loop |
| `frontend/` | Complete modern dark-mode React + Tailwind + Vite dashboard |
| `benchmark_results/` | Benchmark summary JSON, comparative plots, and evaluation data |
| `k8s/` | Production Kubernetes manifests (Deployments, Services, RBAC, HPA, Prometheus) |
| `DEMO_GUIDE.md` | This presentation and viva guide |
