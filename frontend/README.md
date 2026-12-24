# CLOUD-03: Predictive Autoscaling Dashboard

Modern, responsive dark-themed React + Vite dashboard for the final-year capstone project:
**CLOUD-03 — Predictive Autoscaling with Load Forecasting**.

---

## 🚀 Quick Start Guide (PowerShell)

### 1. Launch the Frontend UI (Port 3000)
Open a PowerShell terminal and run:
```powershell
cd C:\Predictive-Autoscaling\frontend
npm run dev
```
Then open your browser at: **[http://localhost:3000](http://localhost:3000)**

---

### 2. (Optional) Run the Existing FastAPI Backend (Port 8000)
To test live backend polling against your existing `app/main.py`:
Open a second PowerShell terminal:
```powershell
cd C:\Predictive-Autoscaling
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000
```
- Root Endpoint: `http://127.0.0.1:8000/`
- Health Endpoint: `http://127.0.0.1:8000/health`
- Workload Telemetry: `http://127.0.0.1:8000/workload`

The frontend automatically detects whether FastAPI is running and displays real-time ping latency on the top navigation bar.

---

## 🌟 Core Features & Pages

| Page | Description | Key Capabilities |
| :--- | :--- | :--- |
| **📊 Overview** | Executive telemetry dashboard | 4 Metric Cards (Current Requests, Elastic Net Predicted Requests, Shannon Burst Status, Desired Replicas), Dual Area/Line workload chart, live scaling feed, and telemetry pipeline breakdown. |
| **⚡ Burst Detection** | Shannon Normalized Entropy engine | Normalized Entropy ($H_n$) chart with dynamic historical mean baseline, burst candidate detection ($H_n < \overline{H}$), mathematical formula breakdown, and detected surge registry. |
| **⚖️ Scaling Decisions** | Predictive replica management | Full decision history, scale-up/down events, formula verification ($\lceil \text{demand} / 20 \rceil + \text{burst\_safety}$), search filters, and one-click CSV export. |
| **☸️ Kubernetes Pods** | Pod fleet & ReplicaSet monitor | **Strictly Offline Preview / Disconnected** (satisfies project evaluation integrity), dynamic pod lifecycle simulation, CPU/memory bars, and step-by-step cluster integration guide. |
| **📜 Event Logs** | System & autoscaling diagnostics | Real-time streaming log terminal, filter by severity (`INFO`, `WARN`, `ERROR`, `SUCCESS`), copy to clipboard, and raw file download. |

---

## 🎛️ Dual-Mode Operation

1. **Demo Mode (ClarkNet Trace):**
   - High-fidelity playback of 120 intervals (10-second aggregations) from the ClarkNet research dataset.
   - Interactive playback controls: **Play / Pause**, **Step Forward**, **Playback Speed (1x, 2x, 4x)**, and **Reset**.
   - Dynamically triggers burst events and pod scaling as the simulation advances.

2. **Live Backend Mode (FastAPI):**
   - Live HTTP polling against `http://127.0.0.1:8000/workload` and `/health`.
   - Dynamic error catching and latency reporting.
