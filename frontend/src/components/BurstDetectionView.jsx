import React, { useState } from 'react';
import {
  Zap,
  TrendingDown,
  Info,
  ShieldAlert,
  Search,
  Filter,
  CheckCircle,
  HelpCircle,
  ArrowDown
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Area,
  AreaChart
} from 'recharts';
import { useApp } from '../context/AppContext';

export default function BurstDetectionView() {
  const { currentData, historyData, allData } = useApp();
  const [searchQuery, setSearchQuery] = useState('');

  // Extract all bursts from entire dataset
  const detectedBursts = allData.filter((d) => d.burstDetected);

  // Filtered bursts for table search
  const filteredBursts = detectedBursts.filter((d) =>
    d.timestamp.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.timeShort.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Compute average normal entropy vs average burst entropy
  const normalItems = allData.filter((d) => !d.burstDetected);
  const avgNormalEntropy = normalItems.length
    ? (normalItems.reduce((acc, c) => acc + c.normalizedEntropy, 0) / normalItems.length).toFixed(4)
    : '0.9850';
  const avgBurstEntropy = detectedBursts.length
    ? (detectedBursts.reduce((acc, c) => acc + c.normalizedEntropy, 0) / detectedBursts.length).toFixed(4)
    : '0.9620';

  // Custom Chart Tooltip for Entropy
  const CustomEntropyTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const dataPoint = payload[0].payload;
      return (
        <div className="bg-dark-900/95 border border-slate-700 p-3 rounded-xl shadow-xl text-xs space-y-1 min-w-[200px]">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1">
            <span className="font-mono text-slate-400">{dataPoint.timeShort}</span>
            {dataPoint.burstDetected && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold text-[10px]">
                BURST CANDIDATE
              </span>
            )}
          </div>
          <div className="flex items-center justify-between text-amber-400 font-mono">
            <span>Normalized Entropy:</span>
            <strong>{dataPoint.normalizedEntropy}</strong>
          </div>
          <div className="flex items-center justify-between text-slate-400 font-mono">
            <span>Historical Mean:</span>
            <span>{avgNormalEntropy}</span>
          </div>
          <div className="flex items-center justify-between text-cyan-400">
            <span>Requests:</span>
            <span className="font-mono">{dataPoint.actualRequests} req</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Zap className="w-5 h-5 fill-amber-400" />
            </div>
            Burst Detection via Shannon Normalized Entropy
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Proactive surge detection identifying request concentrations across a sliding window of K=10 intervals.
          </p>
        </div>

        {/* Current Burst Status Tag */}
        <div
          className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold ${
            currentData.burstDetected
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 glow-amber'
              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
          }`}
        >
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              currentData.burstDetected ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'
            }`}
          />
          <span>
            {currentData.burstDetected
              ? '⚠️ Current State: Burst Candidate Detected (+1 Safety Pod)'
              : '✓ Current State: Entropy Normal (Stable Dispersion)'}
          </span>
        </div>
      </div>

      {/* METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-4 border border-slate-800">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Current Normalized Entropy
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-extrabold font-mono ${
                currentData.burstDetected ? 'text-amber-400' : 'text-slate-100'
              }`}
            >
              {currentData.normalizedEntropy}
            </span>
            <span className="text-xs text-slate-400">H_norm</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Scale: [0.0 - 1.0] max uniformity</p>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-slate-800">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Historical Baseline Mean
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold font-mono text-cyan-300">
              {avgNormalEntropy}
            </span>
            <span className="text-xs text-slate-400">running mean</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Dynamic threshold benchmark</p>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-slate-800">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Sliding Window Size (K)
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold font-mono text-indigo-300">10</span>
            <span className="text-xs text-slate-400">intervals (100s)</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Paper reference specification</p>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-slate-800">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Detected Burst Count
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold font-mono text-amber-400">
              {detectedBursts.length}
            </span>
            <span className="text-xs text-slate-400">burst candidates</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Across evaluated telemetry</p>
        </div>
      </div>

      {/* NORMALIZED ENTROPY CHART */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-amber-400" />
              Normalized Entropy Time Series ($H_n$) vs. Historical Mean Threshold
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Dips below the historical mean indicate request clustering, triggering preemptive replica provisioning
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <div className="flex items-center gap-2">
              <span className="w-3 h-1.5 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
              <span className="text-slate-300">Normalized Entropy (Hn)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-0.5 bg-cyan-400 border border-dashed border-cyan-400" />
              <span className="text-slate-300">Historical Mean Baseline</span>
            </div>
          </div>
        </div>

        <div className="h-[320px] w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={historyData} margin={{ top: 15, right: 10, left: -10, bottom: 0 }}>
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
                domain={[0.93, 1.0]}
              />
              <Tooltip content={<CustomEntropyTooltip />} />
              <ReferenceLine
                y={Number(avgNormalEntropy)}
                stroke="#22d3ee"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{
                  value: 'Historical Mean Baseline',
                  fill: '#22d3ee',
                  fontSize: 10,
                  position: 'insideTopLeft'
                }}
              />
              <Line
                type="monotone"
                dataKey="normalizedEntropy"
                name="Normalized Entropy"
                stroke="#f59e0b"
                strokeWidth={2.5}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (payload.burstDetected) {
                    return (
                      <circle
                        key={`burst-dot-${payload.id}`}
                        cx={cx}
                        cy={cy}
                        r={5}
                        fill="#f59e0b"
                        stroke="#78350f"
                        strokeWidth={2}
                      />
                    );
                  }
                  return (
                    <circle
                      key={`dot-${payload.id}`}
                      cx={cx}
                      cy={cy}
                      r={2}
                      fill="#f59e0b"
                    />
                  );
                }}
                activeDot={{ r: 6, fill: '#f59e0b', stroke: '#ffffff' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* TWO COLUMN: ALGORITHM FORMULATION & DETECTED BURSTS TABLE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Theory & Formulation Card */}
        <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Info className="w-4 h-4 text-cyan-400" />
            Burst Detection Mathematics
          </h4>

          <div className="p-3 bg-dark-950 rounded-xl border border-slate-800 text-xs font-mono text-slate-300 space-y-2">
            <div className="text-amber-400 font-semibold">// 1. Relative Observation Probability</div>
            <div>p_i = w_i / Σ(w_1 .. w_K)</div>

            <div className="text-amber-400 font-semibold pt-2">// 2. Shannon Entropy</div>
            <div>H = - Σ (p_i * ln(p_i))</div>

            <div className="text-amber-400 font-semibold pt-2">// 3. Normalized Entropy</div>
            <div>H_norm = H / ln(K)</div>

            <div className="text-amber-400 font-semibold pt-2">// 4. Burst Candidate Criterion</div>
            <div>Burst = (H_norm &lt; H_hist_mean)</div>
          </div>

          <div className="text-xs text-slate-400 space-y-2 leading-relaxed">
            <p>
              <strong className="text-slate-200">Why Entropy Drops:</strong> When incoming HTTP requests are evenly spread across the window ($K=10$), maximum disorder occurs and $H_n \to 1.0$.
            </p>
            <p>
              When a sudden load spike strikes, requests concentrate heavily into 1 or 2 intervals. This concentration collapses entropy ($H_n \ll 1.0$), signaling an imminent surge.
            </p>
            <p>
              <strong className="text-amber-400">Autoscaling Action:</strong> The system automatically assigns <strong>+1 safety replica</strong> to absorb transient burst spikes before response latencies degrade.
            </p>
          </div>
        </div>

        {/* Detected Bursts Table */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                Detected Burst Candidates Registry ({detectedBursts.length} Total)
              </h4>
              <p className="text-xs text-slate-400">Intervals where Normalized Entropy dipped below running mean</p>
            </div>

            {/* Search Box */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search timestamp..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-dark-950 border border-slate-800 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 w-44"
              />
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-dark-950/80 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Interval / Time</th>
                  <th className="py-2.5 px-3">Norm. Entropy</th>
                  <th className="py-2.5 px-3">Actual Load</th>
                  <th className="py-2.5 px-3">Predicted Load</th>
                  <th className="py-2.5 px-3">Desired Pods</th>
                  <th className="py-2.5 px-3">Safety Buffer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {filteredBursts.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-2.5 px-3 text-slate-300">
                      <span className="text-indigo-400 font-semibold">#{b.id}</span> • {b.timeShort}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-amber-400">
                      {b.normalizedEntropy}
                    </td>
                    <td className="py-2.5 px-3 text-cyan-300">
                      {b.actualRequests} req
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">
                      {b.predictedRequests} req
                    </td>
                    <td className="py-2.5 px-3 font-bold text-white">
                      {b.desiredReplicas} replicas
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                        +1 Pod Buffer
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
