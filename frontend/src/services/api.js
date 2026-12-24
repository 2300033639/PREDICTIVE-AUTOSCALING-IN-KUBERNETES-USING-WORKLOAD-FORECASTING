// Service for communicating with the Python FastAPI backend in app/main.py

export const FASTAPI_BASE_URL = typeof window !== 'undefined' && window.location.port === '8000'
  ? window.location.origin
  : (import.meta.env?.VITE_API_URL || 'http://127.0.0.1:8000');

/**
 * Checks the /health endpoint of the FastAPI backend.
 * Measures response latency in milliseconds.
 */
export async function checkBackendHealth() {
  const startTime = performance.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2500);

  try {
    const response = await fetch(`${FASTAPI_BASE_URL}/health`, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'Accept': 'application/json'
      }
    });

    clearTimeout(timeoutId);
    const endTime = performance.now();
    const latency = Math.round(endTime - startTime);

    if (response.ok) {
      const data = await response.json();
      return {
        connected: true,
        status: data.status || 'healthy',
        latency,
        error: null,
        url: FASTAPI_BASE_URL
      };
    } else {
      return {
        connected: false,
        status: 'error',
        latency,
        error: `HTTP Error: ${response.status} ${response.statusText}`,
        url: FASTAPI_BASE_URL
      };
    }
  } catch (err) {
    clearTimeout(timeoutId);
    return {
      connected: false,
      status: 'offline',
      latency: 0,
      error: err.name === 'AbortError' ? 'Connection timed out' : 'Backend offline (http://127.0.0.1:8000)',
      url: FASTAPI_BASE_URL
    };
  }
}

/**
 * Fetches current telemetry from the /workload endpoint in app/main.py.
 */
export async function fetchLiveWorkload() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2500);

  try {
    const response = await fetch(`${FASTAPI_BASE_URL}/workload`, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'Accept': 'application/json'
      }
    });

    clearTimeout(timeoutId);
    if (response.ok) {
      const data = await response.json();
      return {
        success: true,
        data,
        error: null
      };
    } else {
      return {
        success: false,
        data: null,
        error: `Status ${response.status}: ${response.statusText}`
      };
    }
  } catch (err) {
    clearTimeout(timeoutId);
    return {
      success: false,
      data: null,
      error: err.message
    };
  }
}

/**
 * Fetches controller decisions history from /api/controller/decisions.
 */
export async function fetchControllerDecisions(limit = 60) {
  try {
    const response = await fetch(`${FASTAPI_BASE_URL}/api/controller/decisions?limit=${limit}`, {
      headers: { 'Accept': 'application/json' }
    });
    if (response.ok) {
      return await response.json();
    }
    return { decisions: [] };
  } catch {
    return { decisions: [] };
  }
}

/**
 * Fetches comparative benchmark summary metrics from /api/benchmark/summary.
 */
export async function fetchBenchmarkSummary() {
  try {
    const response = await fetch(`${FASTAPI_BASE_URL}/api/benchmark/summary`, {
      headers: { 'Accept': 'application/json' }
    });
    if (response.ok) {
      return await response.json();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Starts live synthetic traffic injection at target RPS.
 */
export async function startTrafficGenerator(rps = 20, duration = 120, mode = 'steady') {
  try {
    const response = await fetch(`${FASTAPI_BASE_URL}/api/traffic/start?rps=${rps}&duration=${duration}&mode=${mode}`, {
      method: 'POST',
      headers: { 'Accept': 'application/json' }
    });
    return await response.json();
  } catch (err) {
    return { error: err.message };
  }
}

/**
 * Stops live traffic injection.
 */
export async function stopTrafficGenerator() {
  try {
    const response = await fetch(`${FASTAPI_BASE_URL}/api/traffic/stop`, {
      method: 'POST',
      headers: { 'Accept': 'application/json' }
    });
    return await response.json();
  } catch (err) {
    return { error: err.message };
  }
}

/**
 * Fetches status of the traffic generator.
 */
export async function fetchTrafficStatus() {
  try {
    const response = await fetch(`${FASTAPI_BASE_URL}/api/traffic/status`, {
      headers: { 'Accept': 'application/json' }
    });
    if (response.ok) {
      return await response.json();
    }
    return { running: false };
  } catch {
    return { running: false };
  }
}

/**
 * Fetches root endpoint info from app/main.py.
 */
export async function fetchRootInfo() {
  try {
    const response = await fetch(`${FASTAPI_BASE_URL}/`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });
    if (response.ok) {
      return await response.json();
    }
    return null;
  } catch {
    return null;
  }
}
