import React, { useState, useMemo } from 'react';
import {
  Terminal,
  Search,
  Filter,
  Trash2,
  Copy,
  Download,
  CheckCircle,
  AlertTriangle,
  Info,
  XCircle,
  ShieldAlert,
  ArrowUpRight
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function LogsView() {
  const { logs, clearLogs, addLog } = useApp();

  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [copied, setCopied] = useState(false);

  // Filter logs
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchesSearch =
        log.message.toLowerCase().includes(search.toLowerCase()) ||
        log.category.toLowerCase().includes(search.toLowerCase()) ||
        log.timestamp.toLowerCase().includes(search.toLowerCase());

      if (!matchesSearch) return false;
      if (levelFilter !== 'ALL' && log.level !== levelFilter) return false;
      if (categoryFilter !== 'ALL' && log.category !== categoryFilter) return false;

      return true;
    });
  }, [logs, search, levelFilter, categoryFilter]);

  // Copy handler
  const handleCopyLogs = () => {
    const text = filteredLogs
      .map((l) => `[${l.timestamp}] [${l.level}] [${l.category}] ${l.message}`)
      .join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Download handler
  const handleDownloadLogs = () => {
    const text = filteredLogs
      .map((l) => `[${l.timestamp}] [${l.level}] [${l.category}] ${l.message}`)
      .join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'cloud03_system_logs.log');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Level badge renderer
  const renderLevelBadge = (level) => {
    switch (level) {
      case 'SUCCESS':
        return (
          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
            SUCCESS
          </span>
        );
      case 'WARN':
        return (
          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
            WARN
          </span>
        );
      case 'ERROR':
        return (
          <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
            ERROR
          </span>
        );
      case 'INFO':
      default:
        return (
          <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-bold">
            INFO
          </span>
        );
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Terminal className="w-5 h-5" />
            </div>
            Autoscaling Events & Diagnostic Error Logs
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time telemetry stream capturing model training, entropy evaluations, replica mutations, and backend poll errors.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyLogs}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-dark-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-all shadow-sm"
          >
            {copied ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied!' : 'Copy Logs'}</span>
          </button>

          <button
            onClick={handleDownloadLogs}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-dark-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-all shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </button>

          <button
            onClick={clearLogs}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-dark-900 hover:bg-rose-950/40 text-rose-400 border border-slate-700 hover:border-rose-800/40 transition-all shadow-sm"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="glass-panel rounded-2xl p-4 border border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Level Filter Pills */}
          <div className="flex items-center bg-dark-950 p-1 rounded-xl border border-slate-800 text-xs">
            {['ALL', 'INFO', 'WARN', 'ERROR', 'SUCCESS'].map((lvl) => (
              <button
                key={lvl}
                onClick={() => setLevelFilter(lvl)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                  levelFilter === lvl
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          {/* Category Filter Dropdown */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-dark-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Categories</option>
            <option value="AUTOSCALE">Autoscale</option>
            <option value="BURST">Burst Detection</option>
            <option value="MODEL">Model Forecast</option>
            <option value="BACKEND">FastAPI Backend</option>
            <option value="SYSTEM">System Engine</option>
          </select>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search log messages..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 pr-3 py-1.5 text-xs bg-dark-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 w-full md:w-64"
          />
        </div>
      </div>

      {/* TERMINAL LOG VIEWER */}
      <div className="bg-dark-950 rounded-2xl border border-slate-800 p-4 font-mono text-xs shadow-2xl overflow-hidden">
        {/* Terminal Header */}
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800/80 text-slate-500 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-500/80" />
            <span className="w-3 h-3 rounded-full bg-amber-500/80" />
            <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
            <span className="ml-2 font-mono text-slate-400">cloud03-telemetry.log</span>
          </div>
          <div>
            Showing {filteredLogs.length} of {logs.length} events
          </div>
        </div>

        {/* Log Entries Stream */}
        <div className="space-y-2 max-h-[520px] overflow-y-auto pr-2">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12 text-slate-600">
              No log events match the current filter criteria.
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-900/60 transition-colors leading-relaxed"
              >
                {/* Timestamp */}
                <span className="text-slate-500 shrink-0 text-[11px] select-none">
                  {log.timestamp.includes('T') ? log.timestamp.split('T')[1].split('-')[0] : log.timestamp}
                </span>

                {/* Level Badge */}
                <div className="shrink-0">{renderLevelBadge(log.level)}</div>

                {/* Category */}
                <span className="text-slate-400 shrink-0 font-semibold text-[11px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800">
                  [{log.category}]
                </span>

                {/* Message */}
                <span
                  className={`flex-1 break-words ${
                    log.level === 'WARN'
                      ? 'text-amber-300'
                      : log.level === 'ERROR'
                      ? 'text-rose-400 font-semibold'
                      : log.level === 'SUCCESS'
                      ? 'text-emerald-300'
                      : 'text-slate-300'
                  }`}
                >
                  {log.message}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
