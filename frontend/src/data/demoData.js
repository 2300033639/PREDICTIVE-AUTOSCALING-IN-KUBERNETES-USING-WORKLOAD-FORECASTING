import rawDataset from './raw_dataset.json';

export const clarkNetDataset = rawDataset;

export const algorithmConfig = {
  projectName: 'CLOUD-03: Predictive Autoscaling with Load Forecasting',
  datasetSource: 'ClarkNet HTTP Access Logs (10s Aggregation Intervals)',
  windowSizeK: 10,
  requestsPerReplica: 20,
  baseReplicas: 1,
  maxReplicas: 10,
  safetyReplicasOnBurst: 1,
  forecastModel: 'Elastic Net Regressor (alpha=0.1, l1_ratio=0.5, rolling window)',
  burstDetectionMethod: 'Shannon Normalized Entropy (H_norm < H_hist_mean)',
};

export const initialSystemLogs = [
  {
    id: 'log-1',
    timestamp: '1995-09-09T14:20:00-04:00',
    level: 'INFO',
    category: 'SYSTEM',
    message: 'Predictive Autoscaling System initialized. Loaded ClarkNet workload telemetry stream.'
  },
  {
    id: 'log-2',
    timestamp: '1995-09-09T14:21:00-04:00',
    level: 'INFO',
    category: 'MODEL',
    message: 'Local Elastic Net regression model trained on initial rolling window K=10.'
  },
  {
    id: 'log-3',
    timestamp: '1995-09-09T14:22:00-04:00',
    level: 'INFO',
    category: 'ENTROPY',
    message: 'Historical normalized entropy baseline established. Initial mean: 0.9824.'
  },
  {
    id: 'log-4',
    timestamp: '1995-09-09T14:23:20-04:00',
    level: 'SUCCESS',
    category: 'DECISION',
    message: 'Interval #1 evaluated. Predicted: 35.27 req/s -> Calculated Desired Replicas: 2 (Base: 1, Demand: 2, Burst Safety: 0).'
  },
  {
    id: 'log-5',
    timestamp: '1995-09-09T14:31:10-04:00',
    level: 'WARN',
    category: 'BURST',
    message: '⚡ Burst candidate detected! Normalized Entropy dropped to 0.9687 (historical mean: 0.9851). Added +1 safety replica buffer.'
  },
  {
    id: 'log-6',
    timestamp: '1995-09-09T14:31:10-04:00',
    level: 'SUCCESS',
    category: 'AUTOSCALE',
    message: 'Scaling recommendation: Scale UP from 2 to 4 replicas (Predicted demand: 55.27 req, burst safety: +1).'
  }
];

// Helper to generate realistic simulated pod objects based on desired replica count
export function generateSimulatedPods(desiredCount) {
  const nodes = ['worker-node-alpha', 'worker-node-beta', 'worker-node-gamma'];
  const pods = [];
  
  for (let i = 0; i < desiredCount; i++) {
    const podHash = Math.random().toString(36).substring(2, 7);
    const nodeIndex = i % nodes.length;
    // Generate realistic CPU usage between 42% and 88%
    const cpuUsage = Math.floor(45 + Math.random() * 38);
    const memUsage = Math.floor(180 + Math.random() * 60);

    pods.push({
      id: `cloud03-app-pod-${i + 1}-${podHash}`,
      name: `cloud03-app-${podHash}-${i + 1}`,
      namespace: 'default',
      ready: '1/1',
      status: 'Running',
      restarts: 0,
      cpuUsagePercent: cpuUsage,
      memoryMiB: memUsage,
      node: nodes[nodeIndex],
      ip: `10.244.${nodeIndex + 1}.${10 + i}`,
      age: `${Math.floor(8 + i * 3)}m`
    });
  }

  return pods;
}
