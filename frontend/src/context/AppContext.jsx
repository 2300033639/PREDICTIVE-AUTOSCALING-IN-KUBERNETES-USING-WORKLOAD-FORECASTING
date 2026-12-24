import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { clarkNetDataset, algorithmConfig, initialSystemLogs, generateSimulatedPods } from '../data/demoData';
import {
  checkBackendHealth,
  fetchLiveWorkload,
  fetchControllerDecisions,
  fetchBenchmarkSummary,
  startTrafficGenerator,
  stopTrafficGenerator,
  fetchTrafficStatus
} from '../services/api';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  // Navigation
  const [activeTab, setActiveTab] = useState('overview');

  // Mode: 'demo' or 'live'
  const [mode, setMode] = useState('demo');

  // Simulation playback state (for Demo mode)
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1); // 1x, 2x, 4x
  const [currentIndex, setCurrentIndex] = useState(18); // Start at index 18 so initial chart has context

  // Backend connection state (FastAPI)
  const [backendStatus, setBackendStatus] = useState({
    connected: false,
    latency: 0,
    status: 'checking',
    error: null,
    lastChecked: null
  });

  // Kubernetes cluster state
  const [k8sStatus, setK8sStatus] = useState({
    connected: false,
    provider: null,
    context: null,
    mode: 'simulation',
    message: 'Disconnected: No active Kubernetes API server detected. Running in Standalone / Preview mode.'
  });

  // Benchmark summary data
  const [benchmarkSummary, setBenchmarkSummary] = useState(null);

  // Traffic injector status
  const [trafficStatus, setTrafficStatus] = useState({
    running: false,
    target_rps: 0,
    mode: 'idle',
    total_generated: 0
  });

  // Live telemetry history
  const [liveHistory, setLiveHistory] = useState([]);
  const [liveWorkload, setLiveWorkload] = useState(null);

  // Logs stream
  const [logs, setLogs] = useState(initialSystemLogs);

  // Helper to add a log entry
  const addLog = useCallback((level, category, message) => {
    const newLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      level,
      category,
      message
    };
    setLogs((prev) => [newLog, ...prev.slice(0, 249)]); // Keep last 250
  }, []);

  // Periodic Backend Health Check
  const checkBackend = useCallback(async () => {
    const result = await checkBackendHealth();
    setBackendStatus({
      connected: result.connected,
      latency: result.latency,
      status: result.status,
      error: result.error,
      lastChecked: new Date().toLocaleTimeString()
    });
    return result;
  }, []);

  // Initial checks
  useEffect(() => {
    checkBackend();
    const interval = setInterval(checkBackend, 5000);
    return () => clearInterval(interval);
  }, [checkBackend]);

  // Load benchmark summary on mount
  useEffect(() => {
    fetchBenchmarkSummary().then((data) => {
      if (data) setBenchmarkSummary(data);
    });
  }, []);

  // Poll traffic injector status
  const refreshTrafficStatus = useCallback(async () => {
    const st = await fetchTrafficStatus();
    if (st) setTrafficStatus(st);
  }, []);

  // Controls for Traffic Injector
  const triggerTraffic = useCallback(async (rps = 20, duration = 120, modeName = 'steady') => {
    addLog('INFO', 'LOAD_TEST', `Starting traffic generator: ${rps} RPS (${modeName}) for ${duration}s.`);
    const res = await startTrafficGenerator(rps, duration, modeName);
    await refreshTrafficStatus();
    return res;
  }, [addLog, refreshTrafficStatus]);

  const haltTraffic = useCallback(async () => {
    addLog('WARN', 'LOAD_TEST', 'Traffic generator stopped manually.');
    const res = await stopTrafficGenerator();
    await refreshTrafficStatus();
    return res;
  }, [addLog, refreshTrafficStatus]);

  // Current active data point
  const currentData = mode === 'demo'
    ? clarkNetDataset[currentIndex] || clarkNetDataset[0]
    : (liveHistory.length > 0
        ? liveHistory[liveHistory.length - 1]
        : {
            id: 'live-init',
            timestamp: new Date().toISOString(),
            timeShort: new Date().toLocaleTimeString(),
            actualRequests: liveWorkload?.current_interval_requests ?? 0,
            predictedRequests: liveWorkload ? Math.round((liveWorkload.current_interval_requests || 1) * 1.15) : 0,
            burstDetected: false,
            normalizedEntropy: 0.985,
            desiredReplicas: 1,
            action: 'maintain'
          });

  // Simulated pods matching current replica count
  const [pods, setPods] = useState(() => generateSimulatedPods(currentData.desiredReplicas || 2));

  // Update pods whenever desired replicas change
  useEffect(() => {
    const targetCount = currentData.desiredReplicas || 1;
    setPods(generateSimulatedPods(targetCount));
  }, [currentData.desiredReplicas]);

  // Historical data slice for charts
  const historyWindow = 40;
  const historyData = mode === 'demo'
    ? clarkNetDataset.slice(Math.max(0, currentIndex - historyWindow + 1), currentIndex + 1)
    : (liveHistory.length > 0 ? liveHistory.slice(-historyWindow) : [currentData]);

  // Simulation step forward (Demo mode)
  const stepForward = useCallback(() => {
    setCurrentIndex((prev) => {
      const next = prev + 1;
      if (next >= clarkNetDataset.length) {
        setIsPlaying(false);
        return prev;
      }

      const prevItem = clarkNetDataset[prev];
      const nextItem = clarkNetDataset[next];

      // Auto-log burst candidate
      if (nextItem.burstDetected && !prevItem.burstDetected) {
        addLog(
          'WARN',
          'BURST',
          `⚡ Burst Candidate triggered at ${nextItem.timeShort}! H_norm: ${nextItem.normalizedEntropy} (< historical baseline). Added +1 safety replica buffer.`
        );
      }

      // Auto-log scaling actions
      if (nextItem.desiredReplicas > prevItem.desiredReplicas) {
        addLog(
          'SUCCESS',
          'AUTOSCALE',
          `📈 Scale UP event: Replicas increased ${prevItem.desiredReplicas} → ${nextItem.desiredReplicas} (Demand: ${nextItem.predictedRequests} req/s).`
        );
      } else if (nextItem.desiredReplicas < prevItem.desiredReplicas) {
        addLog(
          'INFO',
          'AUTOSCALE',
          `📉 Scale DOWN event: Replicas reduced ${prevItem.desiredReplicas} → ${nextItem.desiredReplicas} (Demand cooled to ${nextItem.predictedRequests} req/s).`
        );
      }

      return next;
    });
  }, [addLog]);

  const stepBackward = useCallback(() => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const resetSimulation = useCallback(() => {
    setIsPlaying(false);
    setCurrentIndex(10);
    addLog('INFO', 'SIMULATION', 'Simulation reset to baseline interval #10.');
  }, [addLog]);

  // Simulation timer loop (Demo mode)
  useEffect(() => {
    if (!isPlaying || mode !== 'demo') return;

    const baseDelay = 2000;
    const intervalMs = Math.max(250, Math.floor(baseDelay / playbackSpeed));

    const timer = setInterval(() => {
      stepForward();
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isPlaying, playbackSpeed, mode, stepForward]);

  // Live polling effect when in 'live' mode
  useEffect(() => {
    if (mode !== 'live') return;

    let isMounted = true;
    const pollLive = async () => {
      // 1. Poll workload
      const workloadRes = await fetchLiveWorkload();
      // 2. Poll controller decisions
      const decisionsRes = await fetchControllerDecisions(50);
      // 3. Poll traffic status
      const trStatus = await fetchTrafficStatus();

      if (!isMounted) return;

      if (trStatus) setTrafficStatus(trStatus);

      if (decisionsRes?.decisions && decisionsRes.decisions.length > 0) {
        // Map controller decisions to timeline items
        const mapped = decisionsRes.decisions.map((d, idx) => {
          const timeShort = d.timestamp.includes('T')
            ? d.timestamp.split('T')[1].split('.')[0]
            : d.timestamp;
          return {
            id: `ctrl-${idx + 1}`,
            timestamp: d.timestamp,
            timeShort,
            actualRequests: Math.round(d.actual_rps * 10),
            actualRps: d.actual_rps,
            predictedRequests: Math.round(d.forecast_rps * 10) / 10,
            burstDetected: Boolean(d.burst_detected),
            normalizedEntropy: d.entropy ? Number(d.entropy.toFixed(4)) : 0.985,
            desiredReplicas: d.desired_replicas || 1,
            action: (d.action || 'MAINTAIN').toLowerCase()
          };
        });

        setLiveHistory(mapped);

        // Check if latest action needs logging
        if (mapped.length > 0) {
          const latest = mapped[mapped.length - 1];
          if (latest.burstDetected) {
            addLog('WARN', 'BURST', `⚡ Live Burst detected! Entropy=${latest.normalizedEntropy}. Desired pods=${latest.desiredReplicas}`);
          }
        }
      } else if (workloadRes.success) {
        setLiveWorkload(workloadRes.data);
        const reqs = workloadRes.data.current_interval_requests || 0;
        const predicted = Math.round(reqs * 1.15 * 10) / 10;
        const replicas = Math.max(1, Math.min(6, Math.ceil(predicted / 20)));
        const now = new Date();

        const point = {
          id: `live-${Date.now()}`,
          timestamp: now.toISOString(),
          timeShort: now.toLocaleTimeString(),
          actualRequests: reqs,
          actualRps: round(reqs / 10, 2),
          predictedRequests: predicted,
          burstDetected: reqs > 45,
          normalizedEntropy: reqs > 45 ? 0.962 : 0.985,
          desiredReplicas: replicas + (reqs > 45 ? 1 : 0),
          action: reqs > 45 ? 'scale_up' : 'maintain'
        };

        setLiveHistory((prev) => [...prev.slice(-59), point]);
      }
    };

    pollLive();
    const liveInterval = setInterval(pollLive, 3000);
    return () => {
      isMounted = false;
      clearInterval(liveInterval);
    };
  }, [mode, addLog]);

  const value = {
    // Nav
    activeTab,
    setActiveTab,
    // Mode
    mode,
    setMode,
    // Playback
    isPlaying,
    setIsPlaying,
    togglePlay: () => setIsPlaying((p) => !p),
    playbackSpeed,
    setPlaybackSpeed,
    currentIndex,
    setCurrentIndex,
    stepForward,
    stepBackward,
    resetSimulation,
    // Telemetry data
    currentData,
    historyData,
    liveHistory,
    datasetLength: clarkNetDataset.length,
    allData: mode === 'demo' ? clarkNetDataset : (liveHistory.length > 0 ? liveHistory : clarkNetDataset),
    algorithmConfig,
    // Backend & K8s
    backendStatus,
    checkBackend,
    k8sStatus,
    pods,
    // Benchmark
    benchmarkSummary,
    // Traffic generator
    trafficStatus,
    triggerTraffic,
    haltTraffic,
    // Logs
    logs,
    addLog,
    clearLogs: () => setLogs([])
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

function round(val, dec = 2) {
  return Number(Math.round(val + 'e' + dec) + 'e-' + dec);
}
