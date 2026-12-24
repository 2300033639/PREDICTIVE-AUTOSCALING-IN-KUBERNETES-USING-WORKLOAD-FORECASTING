import React from 'react';
import { useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import TopNavbar from './components/TopNavbar';
import OverviewView from './components/OverviewView';
import BurstDetectionView from './components/BurstDetectionView';
import ScalingDecisionsView from './components/ScalingDecisionsView';
import BenchmarkView from './components/BenchmarkView';
import KubernetesView from './components/KubernetesView';
import LogsView from './components/LogsView';

export default function App() {
  const { activeTab } = useApp();

  return (
    <div className="flex min-h-screen bg-dark-950 text-slate-100 font-sans antialiased">
      {/* Left Navigation Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopNavbar />

        <main className="flex-1 overflow-y-auto">
          {activeTab === 'overview' && <OverviewView />}
          {activeTab === 'burst' && <BurstDetectionView />}
          {activeTab === 'decisions' && <ScalingDecisionsView />}
          {activeTab === 'benchmark' && <BenchmarkView />}
          {activeTab === 'kubernetes' && <KubernetesView />}
          {activeTab === 'logs' && <LogsView />}
        </main>
      </div>
    </div>
  );
}
