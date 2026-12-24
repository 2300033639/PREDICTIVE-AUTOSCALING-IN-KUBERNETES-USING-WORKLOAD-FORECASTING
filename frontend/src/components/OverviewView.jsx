import React from 'react';
import {
  Activity,
  TrendingUp,
  Zap,
  Server,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  Info,
  Terminal
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';
import { useApp } from '../context/AppContext';

export default function OverviewView() {
  const { currentData, historyData, mode, backendStatus, setActiveTab } = useApp();

  // Custom Chart Tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const dataPoint = payload[0].payload;
      return (
        <div className="bg-dark-900/95 border border-slate-700/80 p-3 rounded-xl shadow-2xl backdrop-blur-md text-xs space-y-1.5 min-w-[210px]">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <span className="font-mono text-slate-400">{dataPoint.timeShort || label}</span>
            {dataPoint.burstDetected && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                BURST CANDIDATE
              </span>
            )}
          </div>
          <div className="flex items-center justify-between text-cyan-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
              Actual Requests:
            </span>
            <span className="font-mono font-bold">{dataPoint.actualRequests}</span>
          </div>
          <div className="flex items-center justify-between text-indigo-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
              Predicted Requests:
            </span>
            <span className="font-mono font-bold">{dataPoint.predictedRequests}</span>
          </div>
          <div className="flex items-center justify-between text-slate-400 border-t border-slate-800 pt-1.5">
            <span>Normalized Entropy:</span>
            <span className="font-mono text-slate-300">{dataPoint.normalizedEntropy}</span>
          </div>
          <div className="flex items-center justify-between text-slate-400">
            <span>Desired Replicas:</span>
            <span className="font-mono font-bold text-indigo-300">{dataPoint.desiredReplicas} pods</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      {/* Backend Connection Advisory (if backend is offline) */}
      {!backendStatus.connected && (
        <div className="bg-dark-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-200">
                FastAPI Backend Not Running at http://127.0.0.1:8000
              </h4>
              <p className="text-xs text-slate-400">
                The dashboard is running in high-fidelity Demo Mode using ClarkNet dataset telemetry. To test live endpoints, start the backend in another PowerShell terminal.
              </p>
            </div>
          </div>
          <div className="bg-dark-950 px-3 py-1.5 rounded-lg border border-slate-800 font-mono text-xs text-slate-300 flex items-center gap-2 select-all">
            <Terminal className="w-3.5 h-3.5 text-slate-500" />
            <span>uvicorn app.main:app --reload</span>
          </div>
        </div>
      )}

      {/* TOP 4 DASHBOARD METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1: Current Requests */}
        <div className="glass-panel glass-panel-hover rounded-2xl p-5 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider uppercase text-slate-400">
              Current Requests
            </span>
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold font-mono tracking-tight text-white">
              {currentData.actualRequests}
            </span>
            <span className="text-xs text-slate-400 font-medium">req / 10s</span>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs border-t border-slate-800/80 pt-3">
            <span className="text-slate-400">Source:</span>
            <span className="font-mono text-slate-300">
              {mode === 'demo' ? 'ClarkNet Trace' : 'FastAPI /workload'}
            </span>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 to-blue-500 opacity-60" />
        </div>

        {/* Card 2: Predicted Requests */}
        <div className="glass-panel glass-panel-hover rounded-2xl p-5 relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider uppercase text-slate-400">
              Predicted Requests
            </span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold font-mono tracking-tight text-indigo-300">
              {currentData.predictedRequests}
            </span>
            <span className="text-xs text-slate-400 font-medium">forecast (t+1)</span>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs border-t border-slate-800/80 pt-3">
            <span className="text-slate-400">Model:</span>
            <span className="font-mono text-indigo-300">Elastic Net (K=10)</span>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-purple-500 opacity-60" />
        </div>

        {/* Card 3: Burst Detection Status */}
        <div
          onClick={() => setActiveTab('burst')}
          className={`glass-panel glass-panel-hover rounded-2xl p-5 relative overflow-hidden cursor-pointer transition-all ${
            currentData.burstDetected ? 'border-amber-500/50 glow-amber' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider uppercase text-slate-400">
              Burst Detection
            </span>
            <div
              className={`p-2 rounded-xl border ${
                currentData.burstDetected
                  ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              <Zap className={`w-4 h-4 ${currentData.burstDetected ? 'fill-amber-400 animate-pulse' : ''}`} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span
              className={`text-xl font-bold tracking-tight ${
                currentData.burstDetected ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {currentData.burstDetected ? 'Candidate Detected' : 'Normal State'}
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs border-t border-slate-800/80 pt-3">
            <span className="text-slate-400">Norm. Entropy (Hn):</span>
            <span className="font-mono font-semibold text-slate-200">
              {currentData.normalizedEntropy}
            </span>
          </div>
          <div
            className={`absolute bottom-0 left-0 right-0 h-1 ${
              currentData.burstDetected ? 'bg-amber-500' : 'bg-emerald-500'
            } opacity-80`}
          />
        </div>

        {/* Card 4: Desired Replicas */}
        <div
          onClick={() => setActiveTab('decisions')}
          className="glass-panel glass-panel-hover rounded-2xl p-5 relative overflow-hidden cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider uppercase text-slate-400">
              Desired Replicas
            </span>
            <div className="p-2 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/20">
              <Server className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold font-mono tracking-tight text-white">
              {currentData.desiredReplicas}
            </span>
            <span className="text-xs text-slate-400 font-medium">Pods required</span>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs border-t border-slate-800/80 pt-3">
            <span className="text-slate-400">Action:</span>
            <span
              className={`font-semibold uppercase tracking-wider text-[11px] px-2 py-0.5 rounded ${
                currentData.action === 'scale_up'
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : currentData.action === 'scale_down'
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {currentData.action === 'scale_up'
                ? 'Scale UP'
                : currentData.action === 'scale_down'
                ? 'Scale DOWN'
                : 'Maintain'}
            </span>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-500 to-indigo-600 opacity-60" />
        </div>
      </div>

      {/* MAIN WORKLOAD CHART: ACTUAL VS PREDICTED */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-800/80 gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-400" />
              Workload Comparison: Actual vs. Predicted Requests
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Real-time synchronization of observed requests (ClarkNet trace) against local Elastic Net forecasts ($K=10$ observations window)
            </p>
          </div>

          {/* Legend Badges */}
          <div className="flex items-center gap-4 text-xs font-medium">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/50" />
              <span className="text-slate-300">Actual Requests</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1.5 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50" />
              <span className="text-slate-300">Predicted (Elastic Net)</span>
            </div>
          </div>
        </div>

        {/* Chart Canvas */}
        <div className="h-[340px] w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={historyData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
              <defs>
                <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="predictedGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="timeShort"
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: '#334155' }}
              />
              <YAxis
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: '#334155' }}
                domain={[0, 'dataMax + 15']}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="actualRequests"
                name="Actual Requests"
                stroke="#22d3ee"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#actualGradient)"
              />
              <Line
                type="monotone"
                dataKey="predictedRequests"
                name="Predicted Requests"
                stroke="#818cf8"
                strokeWidth={2.5}
                strokeDasharray="4 4"
                dot={{ r: 2, fill: '#818cf8' }}
                activeDot={{ r: 5, fill: '#6366f1' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* LOWER SECTION: DECISIONS FEED & SYSTEM ARCHITECTURE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Decisions Feed */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-5 border border-slate-800">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-400" />
                Live Scaling Decisions Feed
              </h4>
              <p className="text-xs text-slate-400">Latest telemetry evaluations and replica recommendations</p>
            </div>
            <button
              onClick={() => setActiveTab('decisions')}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
            >
              View Full Table →
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {historyData.slice(-4).reverse().map((item, idx) => (
              <div
                key={item.id || idx}
                className="bg-dark-950/70 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-slate-400">{item.timeShort}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-300">
                      Actual: <strong className="text-cyan-400">{item.actualRequests}</strong>
                    </span>
                    <span className="text-slate-500">•</span>
                    <span className="text-slate-300">
                      Predicted: <strong className="text-indigo-300">{item.predictedRequests}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {item.burstDetected && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                      BURST
                    </span>
                  )}
                  <div className="flex items-center gap-1.5 font-mono">
                    <span className="text-slate-400">Replicas:</span>
                    <span className="font-bold text-white px-2 py-0.5 bg-slate-800 rounded">
                      {item.desiredReplicas}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Predictive Autoscaling Pipeline Overview */}
        <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            Autoscaling Architecture
          </h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Multi-stage forecasting and burst detection engine mitigating autoscaling reaction lag:
          </p>

          <div className="space-y-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-dark-950 border border-slate-800">
              <span className="font-semibold text-cyan-400 block mb-0.5">1. Telemetry Ingress</span>
              <p className="text-slate-400">Sliding historical window (K=10 intervals) of HTTP requests.</p>
            </div>

            <div className="p-2.5 rounded-xl bg-dark-950 border border-slate-800">
              <span className="font-semibold text-amber-400 block mb-0.5">2. Shannon Entropy Filter</span>
              <p className="text-slate-400">Measures distribution dispersion. Detects burst candidates when $H_n$ drops below historical mean.</p>
            </div>

            <div className="p-2.5 rounded-xl bg-dark-950 border border-slate-800">
              <span className="font-semibold text-indigo-400 block mb-0.5">3. Elastic Net Forecasting</span>
              <p className="text-slate-400">Predicts load $t+1$ with combined $L_1$ and $L_2$ regularization.</p>
            </div>

            <div className="p-2.5 rounded-xl bg-dark-950 border border-slate-800">
              <span className="font-semibold text-violet-400 block mb-0.5">4. Pod Replicas Calculation</span>
              <p className="text-slate-400 font-mono text-[11px]">Replicas = ceil(Demand / 20) + (Burst ? 1 : 0)</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
