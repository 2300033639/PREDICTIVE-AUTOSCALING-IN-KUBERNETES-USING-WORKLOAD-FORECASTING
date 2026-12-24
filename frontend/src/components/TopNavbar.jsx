import React from 'react';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Radio,
  Database,
  Server,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Sliders,
  ExternalLink,
  Zap,
  Activity,
  Square
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function TopNavbar() {
  const {
    mode,
    setMode,
    isPlaying,
    togglePlay,
    playbackSpeed,
    setPlaybackSpeed,
    currentIndex,
    datasetLength,
    currentData,
    stepForward,
    stepBackward,
    resetSimulation,
    backendStatus,
    checkBackend,
    trafficStatus,
    triggerTraffic,
    haltTraffic
  } = useApp();

  return (
    <header className="h-16 bg-dark-900/90 backdrop-blur-md border-b border-slate-800 px-6 flex items-center justify-between sticky top-0 z-20">
      {/* Left: Mode Selection & Telemetry Timestamp */}
      <div className="flex items-center gap-4">
        {/* Live vs Demo Toggle */}
        <div className="bg-dark-950 p-1 rounded-xl border border-slate-800 flex items-center shadow-inner">
          <button
            onClick={() => setMode('demo')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              mode === 'demo'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Replay actual ClarkNet workload observations and Elastic Net forecast models"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Demo Data (ClarkNet)</span>
          </button>

          <button
            onClick={() => setMode('live')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              mode === 'live'
                ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Poll live FastAPI endpoints: /health, /workload, and /api/controller/decisions"
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Live Backend Mode</span>
          </button>
        </div>

        {/* Current Timestamp / Step indicator */}
        <div className="hidden lg:flex items-center gap-2.5 px-3 py-1 rounded-lg bg-dark-950 border border-slate-800 text-xs">
          <span className="text-slate-400">Timestamp:</span>
          <span className="font-mono font-medium text-slate-200">
            {currentData.timestamp ? currentData.timestamp : 'Realtime'}
          </span>
          {mode === 'demo' && (
            <span className="text-[11px] font-mono text-indigo-400 border-l border-slate-800 pl-2">
              Interval {currentIndex + 1} / {datasetLength}
            </span>
          )}
        </div>
      </div>

      {/* Center: Controls */}
      {mode === 'demo' ? (
        <div className="flex items-center gap-2 bg-dark-950 px-3 py-1.5 rounded-xl border border-slate-800 shadow-sm">
          {/* Play / Pause */}
          <button
            onClick={togglePlay}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
              isPlaying
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-sm'
            }`}
            title={isPlaying ? 'Pause simulation' : 'Play continuous workload simulation'}
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play Simulation</span>
              </>
            )}
          </button>

          {/* Step Forward */}
          <button
            onClick={stepForward}
            disabled={isPlaying || currentIndex >= datasetLength - 1}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-all"
            title="Advance 1 interval (10 seconds)"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          {/* Speed selector */}
          <div className="flex items-center bg-slate-900 rounded-lg p-0.5 border border-slate-800 text-[11px] font-mono">
            {[1, 2, 4].map((spd) => (
              <button
                key={spd}
                onClick={() => setPlaybackSpeed(spd)}
                className={`px-2 py-0.5 rounded ${
                  playbackSpeed === spd
                    ? 'bg-indigo-600/40 text-indigo-300 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          {/* Reset button */}
          <button
            onClick={resetSimulation}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all"
            title="Reset to initial interval"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        /* LIVE MODE: TRAFFIC INJECTOR CONTROLS */
        <div className="flex items-center gap-2 bg-dark-950 px-3 py-1.5 rounded-xl border border-slate-800 shadow-sm text-xs">
          <span className="text-slate-400 font-semibold flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            <span>Load Injector:</span>
          </span>

          {trafficStatus?.running ? (
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono text-[11px]">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                <span>{trafficStatus.target_rps} RPS ({trafficStatus.mode})</span>
              </span>
              <button
                onClick={haltTraffic}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 font-semibold transition-all"
                title="Halt active traffic"
              >
                <Square className="w-3 h-3 fill-rose-400" />
                <span>Stop</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => triggerTraffic(15, 90, 'steady')}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium transition-all"
                title="Inject 15 RPS steady traffic"
              >
                Steady (15 RPS)
              </button>
              <button
                onClick={() => triggerTraffic(80, 60, 'burst')}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold transition-all shadow-sm"
                title="Inject sudden 80 RPS traffic burst"
              >
                <Zap className="w-3 h-3 fill-amber-400" />
                <span>Spike Burst (80 RPS)</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Right: Backend & K8s Status Indicator */}
      <div className="flex items-center gap-3">
        {/* Backend Status Badge */}
        <button
          onClick={checkBackend}
          className={`group flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs border transition-all ${
            backendStatus.connected
              ? 'bg-emerald-950/30 text-emerald-300 border-emerald-800/40 hover:bg-emerald-900/30'
              : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
          }`}
          title="Click to check FastAPI backend connectivity"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              backendStatus.connected ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
            }`}
          />
          <span className="font-mono">
            {backendStatus.connected
              ? `FastAPI: ${backendStatus.latency}ms`
              : 'FastAPI: Offline'}
          </span>
          <RefreshCw className="w-3 h-3 text-slate-400 group-hover:rotate-180 transition-transform duration-300" />
        </button>

        {/* Kubernetes Disconnected Badge */}
        <div
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs bg-dark-950 border border-slate-800 text-slate-400"
          title="Kubernetes Cluster is disconnected (Requirement 11)"
        >
          <Server className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-mono text-[11px]">K8s: Standalone</span>
        </div>
      </div>
    </header>
  );
}
