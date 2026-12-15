const configuredBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "");
const API_BASE = configuredBase
  ? (configuredBase.endsWith("/api") ? configuredBase : `${configuredBase}/api`)
  : "/api";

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

    const contentType = res.headers.get("content-type");
    if (!res.ok) {
      if (!contentType?.includes("application/json")) {
        throw new Error(
          res.status === 404
            ? "The production API route was not found. Deploy the backend and set VITE_API_BASE_URL in Vercel."
            : `The backend returned HTTP ${res.status}. Check the deployed API service.`
        );
      }

      const err = await res.json().catch(() => ({ detail: "Request failed" }));
      const detail = Array.isArray(err.detail)
        ? err.detail.map((item) => item.msg).join("; ")
        : err.detail;
      throw new Error(detail || `HTTP ${res.status}: ${res.statusText}`);
    }

    // Check if response is json or blob
    if (contentType && contentType.includes("application/pdf")) {
      return res.blob();
    }
    if (!contentType?.includes("application/json")) {
      throw new Error(
        "The API returned a non-JSON response. Set VITE_API_BASE_URL to the deployed backend API in Vercel."
      );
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
