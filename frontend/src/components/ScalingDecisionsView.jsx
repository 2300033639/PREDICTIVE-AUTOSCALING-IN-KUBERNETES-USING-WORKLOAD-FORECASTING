import React, { useState, useMemo } from 'react';
import {
  Scale,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Search,
  Download,
  Filter,
  CheckCircle,
  Clock,
  Layers,
  HelpCircle,
  Sliders
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { useApp } from '../context/AppContext';

export default function ScalingDecisionsView() {
  const { allData, historyData, currentData } = useApp();

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all', 'burst', 'scale_up', 'scale_down'

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    let scaleUps = 0;
    let scaleDowns = 0;
    let maxReplicas = 1;
    let burstCount = 0;

    allData.forEach((item) => {
      if (item.action === 'scale_up') scaleUps++;
      if (item.action === 'scale_down') scaleDowns++;
      if (item.desiredReplicas > maxReplicas) maxReplicas = item.desiredReplicas;
      if (item.burstDetected) burstCount++;
    });

    return {
      total: allData.length,
      scaleUps,
      scaleDowns,
      maxReplicas,
      burstCount
    };
  }, [allData]);

  // Filtered rows for the table
  const filteredRows = useMemo(() => {
    return allData.filter((row) => {
      const matchesSearch =
        row.timestamp.toLowerCase().includes(search.toLowerCase()) ||
        row.timeShort.toLowerCase().includes(search.toLowerCase()) ||
        String(row.id).includes(search);

      if (!matchesSearch) return false;

      if (filterType === 'burst') return row.burstDetected;
      if (filterType === 'scale_up') return row.action === 'scale_up';
      if (filterType === 'scale_down') return row.action === 'scale_down';

      return true;
    });
  }, [allData, search, filterType]);

  // Export CSV handler
  const handleExportCSV = () => {
    const headers = ['id', 'timestamp', 'actual_requests', 'predicted_requests', 'burst_detected', 'normalized_entropy', 'desired_replicas', 'action'];
    const csvContent = [
      headers.join(','),
      ...filteredRows.map((r) =>
        [r.id, `"${r.timestamp}"`, r.actualRequests, r.predictedRequests, r.burstDetected, r.normalizedEntropy, r.desiredReplicas, r.action].join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'cloud03_scaling_decisions.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Scale className="w-5 h-5" />
            </div>
            Predictive Scaling Decisions & Replica Management
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Replicas computed dynamically: Capacity demand (20 req/pod limit) + Preemptive burst buffer (+1 pod).
          </p>
        </div>

        {/* Export CSV Button */}
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-dark-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-all shadow-sm"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Decisions (CSV)</span>
        </button>
      </div>

      {/* SUMMARY STATS TILES */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="glass-panel rounded-2xl p-4 border border-slate-800">
          <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
            Total Intervals
          </span>
          <div className="mt-2 text-2xl font-extrabold font-mono text-white">
            {summaryMetrics.total}
          </div>
          <span className="text-[11px] text-slate-400">10s telemetry epochs</span>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-slate-800">
          <span className="text-xs text-emerald-400 uppercase tracking-wider font-semibold flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5" /> Scale Up Events
          </span>
          <div className="mt-2 text-2xl font-extrabold font-mono text-emerald-400">
            {summaryMetrics.scaleUps}
          </div>
          <span className="text-[11px] text-slate-400">Preemptive expansions</span>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-slate-800">
          <span className="text-xs text-rose-400 uppercase tracking-wider font-semibold flex items-center gap-1">
            <ArrowDownRight className="w-3.5 h-3.5" /> Scale Down Events
          </span>
          <div className="mt-2 text-2xl font-extrabold font-mono text-rose-400">
            {summaryMetrics.scaleDowns}
          </div>
          <span className="text-[11px] text-slate-400">Resource conservation</span>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-slate-800">
          <span className="text-xs text-indigo-400 uppercase tracking-wider font-semibold">
            Max Pods Required
          </span>
          <div className="mt-2 text-2xl font-extrabold font-mono text-indigo-300">
            {summaryMetrics.maxReplicas} pods
          </div>
          <span className="text-[11px] text-slate-400">Peak autoscaling capacity</span>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-slate-800 col-span-2 sm:col-span-1">
          <span className="text-xs text-amber-400 uppercase tracking-wider font-semibold">
            Burst Safety Activations
          </span>
          <div className="mt-2 text-2xl font-extrabold font-mono text-amber-400">
            {summaryMetrics.burstCount}
          </div>
          <span className="text-[11px] text-slate-400">+1 Pod safety triggers</span>
        </div>
      </div>

      {/* REPLICAS & WORKLOAD COMBINED TIMELINE CHART */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-400" />
              Desired Pod Replicas vs. Workload Demand
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Visualizing how the predictive autoscaler steps pod count (right axis) ahead of incoming traffic spikes (left axis)
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <div className="flex items-center gap-2">
              <span className="w-3 h-1.5 rounded-full bg-cyan-400" />
              <span className="text-slate-300">Actual Requests</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-1.5 rounded-full bg-indigo-400" />
              <span className="text-slate-300">Predicted (Elastic Net)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-2 rounded bg-violet-500" />
              <span className="text-violet-300 font-bold">Desired Replicas (Pods)</span>
            </div>
          </div>
        </div>

        <div className="h-[300px] w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={historyData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="timeShort" stroke="#64748b" fontSize={11} tickLine={false} />
              <YAxis
                yAxisId="requests"
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                label={{ value: 'Requests', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 10 }}
              />
              <YAxis
                yAxisId="replicas"
                orientation="right"
                stroke="#a78bfa"
                fontSize={11}
                domain={[0, 6]}
                tickLine={false}
                label={{ value: 'Replicas', angle: 90, position: 'insideRight', fill: '#a78bfa', fontSize: 10 }}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d = payload[0].payload;
                    return (
                      <div className="bg-dark-900 border border-slate-700 p-2.5 rounded-xl text-xs space-y-1 shadow-lg">
                        <div className="font-mono text-slate-400 border-b border-slate-800 pb-1">{d.timeShort}</div>
                        <div className="text-cyan-400">Actual Requests: <strong>{d.actualRequests}</strong></div>
                        <div className="text-indigo-400">Predicted Requests: <strong>{d.predictedRequests}</strong></div>
                        <div className="text-violet-400 font-bold">Desired Replicas: {d.desiredReplicas} pods</div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area
                yAxisId="requests"
                type="monotone"
                dataKey="actualRequests"
                fill="#22d3ee"
                fillOpacity={0.15}
                stroke="#22d3ee"
                strokeWidth={1.5}
              />
              <Line
                yAxisId="requests"
                type="monotone"
                dataKey="predictedRequests"
                stroke="#818cf8"
                strokeWidth={2}
                strokeDasharray="3 3"
                dot={false}
              />
              <Line
                yAxisId="replicas"
                type="stepAfter"
                dataKey="desiredReplicas"
                stroke="#a78bfa"
                strokeWidth={3}
                dot={{ r: 3, fill: '#8b5cf6' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* FILTER CONTROLS & COMPREHENSIVE DECISIONS TABLE */}
      <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-400" />
              Autoscaling Decision Log ({filteredRows.length} Records)
            </h4>
            <p className="text-xs text-slate-400">Detailed historical record of workload, entropy, and replica sizing decisions</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Filter Pills */}
            <div className="bg-dark-950 p-1 rounded-xl border border-slate-800 flex items-center text-xs">
              {[
                { id: 'all', label: 'All' },
                { id: 'burst', label: 'Bursts Only' },
                { id: 'scale_up', label: 'Scale Up' },
                { id: 'scale_down', label: 'Scale Down' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilterType(tab.id)}
                  className={`px-3 py-1 rounded-lg font-medium transition-all ${
                    filterType === tab.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search timestamp / interval..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-dark-950 border border-slate-800 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 w-52"
              />
            </div>
          </div>
        </div>

        {/* Decisions Table */}
        <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-950/90 text-slate-400 font-semibold uppercase tracking-wider sticky top-0 border-b border-slate-800 z-10">
              <tr>
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Actual Load</th>
                <th className="py-2.5 px-3">Predicted Load</th>
                <th className="py-2.5 px-3">Entropy (Hn)</th>
                <th className="py-2.5 px-3">Burst Status</th>
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Desired Replicas</th>
                <th className="py-2.5 px-3">Capacity Sizing Formula</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filteredRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-2.5 px-3 text-slate-500 font-bold">
                    {row.id}
                  </td>
                  <td className="py-2.5 px-3 text-slate-300">
                    <span className="font-semibold">{row.timeShort}</span>
                    <span className="text-[10px] text-slate-400 block font-sans truncate max-w-[140px]">
                      {row.timestamp}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-cyan-300 font-semibold">
                    {row.actualRequests} req
                  </td>
                  <td className="py-2.5 px-3 text-indigo-300 font-semibold">
                    {row.predictedRequests} req
                  </td>
                  <td className="py-2.5 px-3 text-slate-300">
                    {row.normalizedEntropy}
                  </td>
                  <td className="py-2.5 px-3">
                    {row.burstDetected ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                        ⚡ BURST
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">
                        NORMAL
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-sans">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold text-[10px] uppercase ${
                        row.action === 'scale_up'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : row.action === 'scale_down'
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {row.action === 'scale_up' && <ArrowUpRight className="w-3 h-3" />}
                      {row.action === 'scale_down' && <ArrowDownRight className="w-3 h-3" />}
                      {row.action === 'maintain' && <Minus className="w-3 h-3 text-slate-500" />}
                      {row.action === 'scale_up' ? 'Scale UP' : row.action === 'scale_down' ? 'Scale DOWN' : 'Maintain'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-bold text-white">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-950/60 text-indigo-300 border border-indigo-800/40">
                      {row.desiredReplicas} pods
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-[11px] text-slate-400 font-mono">
                    ceil({row.predictedRequests}/20) + {row.burstDetected ? '1 (burst)' : '0'} = {row.desiredReplicas}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
