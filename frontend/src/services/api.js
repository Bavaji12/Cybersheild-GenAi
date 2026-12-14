const configuredBase = import.meta.env.VITE_API_BASE_URL?.trim();
const API_BASE = (
  configuredBase
    ? configuredBase.replace(/\/$/, "")
    : (import.meta.env.DEV ? "http://localhost:8000/api" : "/api")
);

function getHeaders() {
  const token = localStorage.getItem("cybershield_token");
  const headers = {
    "Content-Type": "application/json"
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = { ...getHeaders(), ...(options.headers || {}) };
  if (options.body instanceof FormData) {
    delete headers["Content-Type"];
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);
    const res = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.status === 401) {
      localStorage.removeItem("cybershield_token");
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Request failed" }));
      const detail = Array.isArray(err.detail)
        ? err.detail.map((item) => item.msg).join("; ")
        : err.detail;
      throw new Error(detail || `HTTP ${res.status}: ${res.statusText}`);
    }

    // Check if response is json or blob
    const contentType = res.headers.get("content-type");
    if (contentType && contentType.includes("application/pdf")) {
      return res.blob();
    }
    return await res.json();
  } catch (error) {
    console.error(`API Error [${endpoint}]:`, error);
    if (error.name === "AbortError") {
      throw new Error("The request timed out. Please try again.");
    }
    if (error instanceof TypeError) {
      throw new Error("Unable to reach the backend. Check your network connection and backend status.");
    }
    throw error;
  }
}

export const api = {
  // Auth
  auth: {
    login: (credentials) => request("/auth/login", { method: "POST", body: JSON.stringify(credentials) }),
    register: (userData) => request("/auth/register", { method: "POST", body: JSON.stringify(userData) }),
    getMe: () => request("/auth/me"),
    getProfile: () => request("/auth/profile"),
    toggleMfa: () => request("/auth/toggle-mfa", { method: "POST" }),
    demoLogin: (role = "user") => request(`/auth/demo-login?role=${encodeURIComponent(role)}`, { method: "POST" })
  },

  // Analyzers & Scans
  scan: {
    executeScan: (payload) => request("/analyze/scan", { method: "POST", body: JSON.stringify(payload) }),
    uploadScreenshot: (file) => {
      const form = new FormData();
      form.append("file", file);
      return request("/analyze/screenshot", { method: "POST", body: form });
    },
    uploadFile: (file) => {
      const form = new FormData();
      form.append("file", file);
      return request("/analyze/file", { method: "POST", body: form });
    },
    getHistory: (limit = 20) => request(`/analyze/history?limit=${limit}`),
    getDetails: (scanId) => request(`/analyze/${scanId}`)
  },

  // Dashboard
  dashboard: {
    getSummary: () => request("/dashboard/summary")
  },

  // Copilot
  copilot: {
    chat: (payload) => request("/copilot/chat", { method: "POST", body: JSON.stringify(payload) }),
    explainScan: (scanId) => request(`/copilot/explain/${scanId}`)
  },

  // Attack Chain
  attackChain: {
    generate: (payload) => request("/attack-chain/generate", { method: "POST", body: JSON.stringify(payload) })
  },

  // Incidents
  incidents: {
    report: (payload) => request("/incidents/report", { method: "POST", body: JSON.stringify(payload) }),
    list: () => request("/incidents"),
    toggleAction: (actionId) => request(`/incidents/action/${actionId}/toggle`, { method: "PATCH" })
  },

  // Threat Intel
  intel: {
    lookup: (payload) => request("/threat-intel/lookup", { method: "POST", body: JSON.stringify(payload) }),
    getFeed: () => request("/threat-intel/feed")
  },

  // Reports
  reports: {
    list: () => request("/reports"),
    downloadPdfUrl: (scanId) => `${API_BASE}/reports/${scanId}/download-pdf`,
    downloadJsonUrl: (scanId) => `${API_BASE}/reports/${scanId}/json`
  },

  // Awareness & Quizzes
  awareness: {
    getModules: () => request("/awareness/modules"),
    getQuiz: (category) => request(`/awareness/quiz/${category}`),
    submitQuiz: (payload) => request("/awareness/quiz/submit", { method: "POST", body: JSON.stringify(payload) })
  },

  // Admin
  admin: {
    getMetrics: () => request("/admin/metrics"),
    getAuditLogs: () => request("/admin/audit-logs")
  }
};
