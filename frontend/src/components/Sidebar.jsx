import React from 'react';
import {
  LayoutDashboard,
  Zap,
  Scale,
  Server,
  Terminal,
  Activity,
  Layers,
  ShieldAlert,
  ChevronRight,
  Award
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Sidebar() {
  const { activeTab, setActiveTab, currentData, backendStatus, k8sStatus, logs } = useApp();

  const navItems = [
    {
      id: 'overview',
      label: 'Dashboard Overview',
      shortLabel: 'Overview',
      icon: LayoutDashboard,
      badge: null
    },
    {
      id: 'burst',
      label: 'Burst Detection',
      shortLabel: 'Bursts',
      icon: Zap,
      badge: currentData.burstDetected ? 'BURST' : null,
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30'
    },
    {
      id: 'decisions',
      label: 'Scaling Decisions',
      shortLabel: 'Decisions',
      icon: Scale,
      badge: `${currentData.desiredReplicas} pods`,
      badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
    },
    {
      id: 'benchmark',
      label: 'Benchmark Evaluation',
      shortLabel: 'Benchmark',
      icon: Award,
      badge: '86% Better',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
    },
    {
      id: 'kubernetes',
      label: 'Kubernetes Pods',
      shortLabel: 'Kubernetes',
      icon: Server,
      badge: 'Offline',
      badgeColor: 'bg-slate-700 text-slate-300 border-slate-600'
    },
    {
      id: 'logs',
      label: 'System & Event Logs',
      shortLabel: 'Logs',
      icon: Terminal,
      badge: logs.length > 0 ? `${logs.length}` : null,
      badgeColor: 'bg-slate-800 text-slate-300 border-slate-700'
    }
  ];

  return (
    <aside className="w-64 bg-dark-900 border-r border-slate-800 flex flex-col h-screen sticky top-0 select-none z-30">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 p-0.5 shadow-lg shadow-indigo-500/20 flex items-center justify-center">
            <div className="w-full h-full bg-dark-950 rounded-[10px] flex items-center justify-center">
              <Activity className="w-5 h-5 text-indigo-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm tracking-wide text-white">CLOUD-03</span>
              <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                Capstone
              </span>
            </div>
            <p className="text-xs text-slate-400 truncate max-w-[140px]" title="Predictive Autoscaling">
              Predictive Autoscaler
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
        <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Core Telemetry
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all group ${
                isActive
                  ? 'bg-indigo-600/15 text-indigo-300 border border-indigo-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>

              {item.badge && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded border font-mono font-semibold ${item.badgeColor}`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Live Status Summary Card */}
      <div className="p-3 border-t border-slate-800">
        <div className="bg-dark-950/80 rounded-xl p-3 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
              FastAPI Engine
            </span>
            <span
              className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1.5 ${
                backendStatus.connected
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  backendStatus.connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              {backendStatus.connected ? 'Active' : 'Offline'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
              Kubernetes Cluster
            </span>
            <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
              Disconnected
            </span>
          </div>

          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Model: ElasticNet (K=10)</span>
            <span className="font-mono text-slate-400">v1.0.0</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
