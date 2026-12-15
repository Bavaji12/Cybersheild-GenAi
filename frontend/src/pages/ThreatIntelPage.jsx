import React, { useState, useEffect } from "react";
import { GlobeLock, Search, ShieldAlert, CheckCircle, ExternalLink, RefreshCw, Zap, Landmark, Smartphone, CreditCard, Hash, ReceiptText } from "lucide-react";
import ThreatBadge from "../components/ThreatBadge";
import SearchPredictions from "../components/SearchPredictions";
import { api } from "../services/api";

export default function ThreatIntelPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [searching, setSearching] = useState(false);
  const [feed, setFeed] = useState([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [paymentApp, setPaymentApp] = useState("PhonePe");
  const [paymentSearchType, setPaymentSearchType] = useState("phone");
  const [paymentTerm, setPaymentTerm] = useState("");
  const [paymentResult, setPaymentResult] = useState(null);
  const [paymentSearching, setPaymentSearching] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  const fetchFeed = async () => {
    try {
      setLoadingFeed(true);
      const res = await api.intel.getFeed();
      setFeed(res.indicators || []);
    } catch (err) {
      console.error("Failed to load threat feed", err);
    } finally {
      setLoadingFeed(false);
    }
  };

  useEffect(() => {
    fetchFeed();
  }, []);

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!searchTerm.trim()) return;
    setSearching(true);
    try {
      const res = await api.intel.lookup({ indicator: searchTerm });
      setSearchResult(res);
    } catch (err) {
      console.error("Lookup error", err);
    } finally {
      setSearching(false);
    }
  };

  const handlePaymentSearch = async (e) => {
    if (e) e.preventDefault();
    const term = paymentTerm.trim();
    if (!term) return;

    setPaymentSearching(true);
    setPaymentError("");
    setPaymentResult(null);
    try {
      const indicatorType = paymentSearchType === "phone"
        ? (term.includes("@") ? "upi_vpa" : "phone")
        : paymentSearchType;
      const res = await api.intel.lookup({
        indicator: term,
        indicator_type: indicatorType
      });
      setPaymentResult(res);
    } catch (err) {
      setPaymentError(err.message || "Unable to search this payment identifier.");
    } finally {
      setPaymentSearching(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.25rem" }}>
          <div style={{ padding: "0.35rem", borderRadius: "8px", background: "rgba(0, 242, 254, 0.15)", color: "var(--cyber-cyan)" }}>
            <GlobeLock size={20} />
          </div>
          <h1 className="font-display" style={{ fontSize: "1.65rem", fontWeight: 800 }}>
            THREAT INTELLIGENCE & REPUTATION EXCHANGE
          </h1>
        </div>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>
          Query known Indicators of Compromise (IOCs) across global blacklists, URLhaus, AbuseIPDB, and CyberShield fraud networks.
        </p>
      </div>

      {/* IOC Lookup Search Bar */}
      <div className="cyber-card">
        <h3 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "0.5rem" }}>
          Indicator of Compromise (IOC) Lookup
        </h3>
        <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
          Inspect any domain, IP address, URL, phone number, or UPI VPA against verified threat repositories.
        </p>

        <form onSubmit={handleSearch} style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="e.g. sbi-kyc-verification.online, 192.241.220.12, refund.desk.sbi@ybl"
              className="cyber-input font-mono"
              style={{ fontSize: "0.9rem" }}
            />
            <button type="submit" disabled={searching} className="cyber-btn cyber-btn-primary" style={{ padding: "0 1.5rem" }}>
              <Search size={16} />
              <span>{searching ? "Querying Feeds..." : "Lookup IOC"}</span>
            </button>
          </div>
          <SearchPredictions term={searchTerm} />
        </form>

        {searchResult && (
          <div
            style={{
              marginTop: "1.25rem",
              background: "rgba(11, 15, 25, 0.8)",
              border: `1px solid ${searchResult.is_flagged ? "rgba(239, 68, 68, 0.4)" : "rgba(16, 185, 129, 0.4)"}`,
              borderRadius: "8px",
              padding: "1rem 1.25rem"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <ThreatBadge level={searchResult.is_flagged ? "CRITICAL" : "SAFE"} />
                <span className="font-mono" style={{ fontSize: "0.9rem", fontWeight: 700 }}>
                  {searchResult.indicator}
                </span>
              </div>
              <span className="font-mono" style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                Source: {searchResult.source}
              </span>
            </div>

            <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: "0.4rem" }}>
              <strong>Status: </strong>
              <span style={{ color: searchResult.is_flagged ? "#f87171" : "#34d399", fontWeight: 600 }}>
                {searchResult.threat_label}
              </span>
              {searchResult.is_flagged && ` (Confidence: ${searchResult.confidence}%)`}
            </div>
          </div>
        )}
      </div>

      {/* Payment App Identifier Lookup */}
      <div className="cyber-card">
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem" }}>
          <Landmark size={18} color="var(--cyber-cyan)" />
          <h3 style={{ fontSize: "1.05rem", fontWeight: 700 }}>
            Payment Identifier & Transaction Reference Search
          </h3>
        </div>
        <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
          Search a mobile number, UPI ID, transaction ID, or UTR against known CyberShield cyber records. An unflagged result means no known match was found; it does not prove a payment or account is safe.
        </p>

        <div style={{ display: "flex", gap: "0.6rem", marginBottom: "0.75rem", flexWrap: "wrap" }}>
          {[
            { name: "PhonePe", icon: Smartphone, type: "phone" },
            { name: "Paytm", icon: CreditCard, type: "phone" },
            { name: "Google Pay", icon: Landmark, type: "phone" },
            { name: "Transaction ID", icon: Hash, type: "transaction_id" },
            { name: "UTR Number", icon: ReceiptText, type: "utr" }
          ].map((app) => {
            const Icon = app.icon;
            const selected = app.type === "phone"
              ? paymentSearchType === "phone" && paymentApp === app.name
              : paymentSearchType === app.type;
            return (
              <button
                key={app.name}
                type="button"
                onClick={() => {
                  if (app.type === "phone") {
                    setPaymentApp(app.name);
                  }
                  setPaymentSearchType(app.type);
                  setPaymentResult(null);
                  setPaymentError("");
                }}
                className="cyber-btn"
                style={{
                  padding: "0.45rem 0.75rem",
                  fontSize: "0.75rem",
                  background: selected ? "rgba(0, 242, 254, 0.12)" : "rgba(255, 255, 255, 0.04)",
                  border: `1px solid ${selected ? "var(--cyber-cyan)" : "var(--border-subtle)"}`,
                  color: selected ? "var(--cyber-cyan)" : "var(--text-secondary)"
                }}
              >
                <Icon size={14} />
                {app.name}
              </button>
            );
          })}
        </div>

        <form onSubmit={handlePaymentSearch} style={{ display: "flex", gap: "0.75rem" }}>
          <input
            type="text"
            value={paymentTerm}
            onChange={(e) => {
              setPaymentTerm(e.target.value);
              setPaymentResult(null);
            }}
            placeholder={
              paymentSearchType === "transaction_id"
                ? "Enter transaction ID"
                : paymentSearchType === "utr"
                  ? "Enter UTR number"
                  : `Enter ${paymentApp} mobile number or UPI ID`
            }
            className="cyber-input font-mono"
            style={{ fontSize: "0.9rem" }}
          />
          <button
            type="submit"
            disabled={paymentSearching}
            className="cyber-btn cyber-btn-primary"
            style={{ padding: "0 1.25rem", whiteSpace: "nowrap" }}
          >
            <Search size={15} />
            {paymentSearching
              ? "Searching..."
              : `Search ${paymentSearchType === "transaction_id" ? "Transaction ID" : paymentSearchType === "utr" ? "UTR" : paymentApp}`}
          </button>
        </form>

        {paymentError && (
          <div style={{ marginTop: "0.75rem", color: "#fca5a5", fontSize: "0.82rem" }}>
            {paymentError}
          </div>
        )}

        {paymentResult && (
          <div
            style={{
              marginTop: "1rem",
              borderRadius: "8px",
              border: `1px solid ${paymentResult.is_flagged ? "rgba(239, 68, 68, 0.4)" : "rgba(16, 185, 129, 0.35)"}`,
              background: paymentResult.is_flagged ? "rgba(239, 68, 68, 0.08)" : "rgba(16, 185, 129, 0.06)",
              padding: "1rem"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>
                  {paymentSearchType === "transaction_id"
                    ? "Transaction ID"
                    : paymentSearchType === "utr"
                      ? "UTR number"
                      : `${paymentApp} identifier`}
                </div>
                <div className="font-mono" style={{ fontWeight: 700 }}>{paymentResult.indicator}</div>
              </div>
              <ThreatBadge level={paymentResult.is_flagged ? "CRITICAL" : "SAFE"} />
            </div>
            <div style={{ marginTop: "0.65rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
              <strong>Result: </strong>
              <span style={{ color: paymentResult.is_flagged ? "#f87171" : "#34d399", fontWeight: 600 }}>
                {paymentResult.threat_label}
              </span>
            </div>
            <div style={{ marginTop: "0.35rem", fontSize: "0.78rem", color: "var(--text-muted)" }}>
              Source: {paymentResult.source}
              {paymentResult.is_flagged ? ` | Confidence: ${paymentResult.confidence}%` : " | No confirmed cyber-record match"}
            </div>
          </div>
        )}
      </div>

      {/* Global Threat Feed Table */}
      <div className="cyber-card">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
          <div>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700 }}>Active Global Threat Intelligence Feed</h3>
            <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              High-confidence indicators flagged across banking phishing, botnet IPs, and reported fraud accounts.
            </p>
          </div>
          <button onClick={fetchFeed} className="cyber-btn cyber-btn-secondary" style={{ padding: "0.4rem 0.75rem", fontSize: "0.75rem" }}>
            <RefreshCw size={13} /> Refresh Feed
          </button>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.85rem" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border-subtle)", color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>
                <th style={{ padding: "0.75rem 1rem" }}>Indicator (IOC)</th>
                <th style={{ padding: "0.75rem 1rem" }}>Vector Type</th>
                <th style={{ padding: "0.75rem 1rem" }}>Threat Classification</th>
                <th style={{ padding: "0.75rem 1rem" }}>Confidence</th>
                <th style={{ padding: "0.75rem 1rem" }}>Intelligence Source</th>
                <th style={{ padding: "0.75rem 1rem" }}>Severity</th>
              </tr>
            </thead>
            <tbody>
              {feed.map((item, idx) => (
                <tr key={idx} style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.04)" }}>
                  <td className="font-mono" style={{ padding: "0.75rem 1rem", color: "var(--text-main)", fontWeight: 600 }}>
                    {item.indicator}
                  </td>
                  <td style={{ padding: "0.75rem 1rem", color: "var(--text-secondary)" }}>
                    {item.type}
                  </td>
                  <td style={{ padding: "0.75rem 1rem", color: "#fca5a5", fontWeight: 600 }}>
                    {item.threat}
                  </td>
                  <td className="font-mono" style={{ padding: "0.75rem 1rem", color: "var(--text-main)" }}>
                    {item.confidence}
                  </td>
                  <td style={{ padding: "0.75rem 1rem", color: "var(--text-muted)" }}>
                    {item.source}
                  </td>
                  <td style={{ padding: "0.75rem 1rem" }}>
                    <ThreatBadge level={item.severity} />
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
