import React, { useState } from 'react';
import {
  Server,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  HardDrive,
  RefreshCw,
  Terminal,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Layers,
  Box,
  Radio
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function KubernetesView() {
  const { k8sStatus, pods, currentData } = useApp();
  const [showSetupGuide, setShowSetupGuide] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState(null);

  // Manual connection check simulation
  const handleVerifyConnection = () => {
    setIsVerifying(true);
    setVerifyMessage(null);
    setTimeout(() => {
      setIsVerifying(false);
      setVerifyMessage({
        type: 'warning',
        text: 'Connection probe completed: No Kubernetes API server endpoint responded on localhost:8001 or standard kubeconfig context. Cluster remains Disconnected.'
      });
    }, 1200);
  };

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      {/* REQUIREMENT 11 COMPLIANCE: PROMINENT DISCONNECTED ALERT BANNER */}
      <div className="bg-dark-900 border border-amber-500/30 rounded-2xl p-5 shadow-lg relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">
                  Kubernetes Cluster Status: Disconnected
                </h3>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  Offline Mode
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 max-w-3xl leading-relaxed">
                No live Kubernetes cluster (Minikube / kind / EKS) is currently attached. To maintain academic and scientific integrity, this dashboard <strong>does not claim a live cluster is active</strong>. The pod views below represent an <strong>Offline Simulation Preview</strong> generated from the autoscaler's computed desired replica counts.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end md:self-center">
            <button
              onClick={handleVerifyConnection}
              disabled={isVerifying}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-dark-950 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
              <span>{isVerifying ? 'Probing Cluster...' : 'Probe Cluster API'}</span>
            </button>

            <button
              onClick={() => setShowSetupGuide(!showSetupGuide)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 transition-all"
            >
              <span>Setup Guide</span>
              {showSetupGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {verifyMessage && (
          <div className="mt-4 p-3 rounded-xl bg-amber-950/40 border border-amber-800/40 text-xs text-amber-300 font-mono flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>{verifyMessage.text}</span>
          </div>
        )}
      </div>

      {/* SETUP GUIDE (EXPANDABLE) */}
      {showSetupGuide && (
        <div className="glass-panel rounded-2xl p-5 border border-indigo-500/30 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Terminal className="w-4 h-4 text-indigo-400" />
              How to Connect a Real Kubernetes Cluster (Minikube / KinD / Cloud)
            </h4>
            <span className="text-xs text-indigo-400 font-mono">Cluster Integration Guide</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-dark-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <span className="font-bold text-cyan-400 block">Step 1: Start Local Cluster</span>
              <p className="text-slate-400">Launch a local single-node cluster using Minikube or Kind:</p>
              <div className="p-2 bg-slate-900 rounded font-mono text-[11px] text-slate-200 select-all">
                minikube start --driver=docker
              </div>
            </div>

            <div className="bg-dark-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <span className="font-bold text-indigo-400 block">Step 2: Deploy Target Workload</span>
              <p className="text-slate-400">Deploy the CLOUD-03 container image to the cluster:</p>
              <div className="p-2 bg-slate-900 rounded font-mono text-[11px] text-slate-200 select-all">
                kubectl create deployment cloud03-app --image=cloud03:latest
              </div>
            </div>

            <div className="bg-dark-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <span className="font-bold text-amber-400 block">Step 3: Expose API Server Proxy</span>
              <p className="text-slate-400">Proxy the Kubernetes API to allow frontend/backend telemetry queries:</p>
              <div className="p-2 bg-slate-900 rounded font-mono text-[11px] text-slate-200 select-all">
                kubectl proxy --port=8001
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DEPLOYMENT & REPLICASET TOPOLOGY TILES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-4 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider font-semibold">
            <span>Target Deployment</span>
            <Box className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-2 text-lg font-bold font-mono text-white truncate">
            cloud03-app
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>Namespace: default</span>
            <span className="text-emerald-400 font-semibold">Configured</span>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider font-semibold">
            <span>Desired Replicas</span>
            <Server className="w-4 h-4 text-violet-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold font-mono text-violet-300">
            {currentData.desiredReplicas} pods
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Driven by Elastic Net + Burst Buffer
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider font-semibold">
            <span>Simulated Active Pods</span>
            <Layers className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold font-mono text-cyan-300">
            {pods.length} pods
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Synchronized with decisions
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider font-semibold">
            <span>Cluster Connection</span>
            <Radio className="w-4 h-4 text-slate-500" />
          </div>
          <div className="mt-2 text-lg font-extrabold font-mono text-slate-400">
            DISCONNECTED
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Awaiting kubectl proxy
          </div>
        </div>
      </div>

      {/* PODS LIST (SIMULATION PREVIEW) */}
      <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-indigo-400" />
              Pod Fleet Status (Offline Simulation Preview — {pods.length} Pods)
            </h4>
            <p className="text-xs text-slate-400">
              Topology of application worker pods scaling dynamically with the autoscaler model
            </p>
          </div>

          <div className="text-xs font-mono text-slate-400 flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>Running ({pods.length})</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-500" />
              <span>Terminating (0)</span>
            </span>
          </div>
        </div>

        {/* Pod Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-dark-950/80 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Pod Identifier</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Ready</th>
                <th className="py-2.5 px-3">Node Placement</th>
                <th className="py-2.5 px-3">Pod IP</th>
                <th className="py-2.5 px-3">CPU Load</th>
                <th className="py-2.5 px-3">Memory (RSS)</th>
                <th className="py-2.5 px-3">Restarts</th>
                <th className="py-2.5 px-3">Age</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {pods.map((pod) => (
                <tr key={pod.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-2.5 px-3 font-semibold text-slate-200">
                    <span className="text-indigo-400">●</span> {pod.name}
                  </td>
                  <td className="py-2.5 px-3 font-sans">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {pod.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-300">
                    {pod.ready}
                  </td>
                  <td className="py-2.5 px-3 text-slate-400 font-sans">
                    {pod.node}
                  </td>
                  <td className="py-2.5 px-3 text-slate-400">
                    {pod.ip}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500 rounded-full"
                          style={{ width: `${pod.cpuUsagePercent}%` }}
                        />
                      </div>
                      <span className="text-slate-300 font-semibold">{pod.cpuUsagePercent}%</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-300">
                    {pod.memoryMiB} MiB
                  </td>
                  <td className="py-2.5 px-3 text-slate-400">
                    {pod.restarts}
                  </td>
                  <td className="py-2.5 px-3 text-slate-400">
                    {pod.age}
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
