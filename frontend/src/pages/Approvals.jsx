import { useState, useEffect } from "react";
import api from "../utils/api";

const TIME_FILTERS = ["12 months", "30 days", "7 days", "24 hours"];

export default function Approvals() {
  const [stats, setStats] = useState({ allClaims: 0, paidClaims: 0, pendingClaims: 0, rejectedClaims: 0, teamMembers: 0 });
  const [requests, setRequests] = useState([]);
  const [timeFilter, setTimeFilter] = useState("12 months");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const [viewExpense, setViewExpense] = useState(null);

  useEffect(() => { fetchData(); }, [timeFilter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, reqRes] = await Promise.all([
        api.get("/approvals/stats/"),
        api.get("/approvals/", { params: { time_filter: timeFilter } }),
      ]);
      setStats(statsRes.data);
      setRequests(reqRes.data.results || reqRes.data);
    } catch (err) {
      console.error("Failed to load approvals:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id, action) => {
    setActionLoading((a) => ({ ...a, [id]: action }));
    try {
      await api.post(`/approvals/${id}/${action}/`);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || `Failed to ${action} expense`);
    } finally {
      setActionLoading((a) => ({ ...a, [id]: null }));
    }
  };

  const STAT_CARDS = [
    { label: "All Claims", key: "allClaims", icon: "📋", color: "var(--cyan-600)", bg: "var(--cyan-50)" },
    { label: "Paid Claims", key: "paidClaims", icon: "💳", color: "#166534", bg: "#dcfce7" },
    { label: "Pending Claims", key: "pendingClaims", icon: "⏳", color: "#854d0e", bg: "#fef9c3" },
    { label: "Rejected Claims", key: "rejectedClaims", icon: "🚫", color: "#991b1b", bg: "#fee2e2" },
    { label: "Team Members", key: "teamMembers", icon: "👥", color: "var(--gray-700)", bg: "var(--gray-100)" },
  ];

  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "1rem" }}>
        {STAT_CARDS.map((s, i) => (
          <div key={i} className="stat-card" style={{ animationDelay: `${i * 0.06}s` }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.5rem" }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: s.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1rem" }}>{s.icon}</div>
              <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--gray-500)", textTransform: "uppercase", letterSpacing: "0.04em" }}>{s.label}</span>
            </div>
            <div style={{ fontSize: "2rem", fontWeight: 800, color: s.color, fontFamily: "var(--font-heading)" }}>
              {stats[s.key]}
            </div>
          </div>
        ))}
      </div>

      {/* Expense Requests Table */}
      <div className="section-card">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.25rem", flexWrap: "wrap", gap: "0.75rem" }}>
          <h3 style={{ fontFamily: "var(--font-heading)", fontSize: "1rem", fontWeight: 700 }}>Expense Requests</h3>
          <div className="time-filters">
            {TIME_FILTERS.map((f) => (
              <button key={f} className={`time-pill ${timeFilter === f ? "active" : ""}`} onClick={() => setTimeFilter(f)}>{f}</button>
            ))}
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "3rem", color: "var(--gray-400)" }}>
            <span className="spinner" style={{ width: 28, height: 28 }} />
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="expenso-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Expense Name</th>
                  <th>Category</th>
                  <th>Submission Date</th>
                  <th>Amount</th>
                  <th>Pipeline</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.length === 0 ? (
                  <tr><td colSpan={7}><div className="empty-state"><p>No expenses found for approval.</p></div></td></tr>
                ) : requests.map((req) => (
                  <tr key={req.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div style={{
                          width: 30, height: 30, borderRadius: "50%",
                          background: "var(--cyan-100)", color: "var(--cyan-700)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: "0.8rem", fontWeight: 700, flexShrink: 0,
                        }}>
                          {req.employee_name?.charAt(0)?.toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 500, fontSize: "0.875rem" }}>{req.employee_name}</div>
                          <div style={{ fontSize: "0.75rem", color: "var(--gray-400)" }}>{req.employee_email}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontWeight: 500 }}>{req.name}</td>
                    <td>{req.category}</td>
                    <td>{req.submission_date?.slice(0, 10)}</td>
                    <td style={{ fontWeight: 600, color: "var(--cyan-700)" }}>₹ {req.amount_inr}</td>
                    <td>
                      {/* M=Manager, F=Finance, P=Payment */}
                      <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                        {[
                          { label: "M", title: "Manager" },
                          { label: "F", title: "Finance Dept" },
                          { label: "P", title: "Payment" },
                        ].map(({ label, title }, i) => {
                          const approvedCount = req.approvals_count || 0;
                          const isApproved = approvedCount > i;
                          const isRejected = (req.status === "rejected" || req.status === "Rejected") && i === 0 && !isApproved;
                          const isCurrent = !isApproved && !isRejected && i === approvedCount;
                          return (
                            <div key={i} title={title} style={{
                              width: 26, height: 26, borderRadius: "50%",
                              background: isApproved ? "#16a34a" : isRejected ? "#dc2626" : isCurrent ? "#ef4444" : "#e2e8f0",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: "0.65rem", fontWeight: 700,
                              color: (isApproved || isRejected || isCurrent) ? "white" : "#94a3b8",
                              boxShadow: isCurrent ? "0 0 0 3px rgba(239,68,68,0.2)" : isApproved ? "0 0 0 3px rgba(22,163,74,0.12)" : "none",
                              transition: "all 0.3s",
                              cursor: "default",
                            }}>
                              {isApproved ? "✓" : isRejected ? "✕" : label}
                            </div>
                          );
                        })}
                      </div>
                    </td>
                    <td><span className={`badge badge-${req.status?.toLowerCase()}`}>{req.status}</span></td>
                    <td>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => setViewExpense(req)}>View</button>
                        {req.status === "Pending" && (
                          <>
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => handleAction(req.id, "approve")}
                              disabled={actionLoading[req.id] === "approve"}
                            >
                              {actionLoading[req.id] === "approve" ? <span className="spinner" style={{ width: 12, height: 12 }} /> : "Approve"}
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleAction(req.id, "reject")}
                              disabled={actionLoading[req.id] === "reject"}
                            >
                              {actionLoading[req.id] === "reject" ? <span className="spinner" style={{ width: 12, height: 12 }} /> : "Reject"}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Expense Detail Modal */}
      {viewExpense && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setViewExpense(null)}>
          <div className="modal-box" style={{ maxWidth: 560 }}>
            <div className="modal-header">
              <h2 className="modal-title">Expense Details</h2>
              <button className="modal-close" onClick={() => setViewExpense(null)}>✕</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {[
                ["Expense Name", viewExpense.name],
                ["Category", viewExpense.category],
                ["Amount (INR)", `₹ ${viewExpense.amount_inr}`],
                ["Submitted By", viewExpense.employee_name],
                ["Submission Date", viewExpense.submission_date?.slice(0, 10)],
                ["Description", viewExpense.description],
                ["Status", viewExpense.status],
              ].map(([label, value]) => (
                <div key={label} style={{ display: "flex", gap: "1rem", padding: "0.75rem", background: "var(--gray-50)", borderRadius: "var(--radius-sm)" }}>
                  <div style={{ width: 140, fontSize: "0.82rem", fontWeight: 600, color: "var(--gray-500)", flexShrink: 0 }}>{label}</div>
                  <div style={{ fontSize: "0.9rem", color: "var(--gray-800)" }}>{value}</div>
                </div>
              ))}
              {viewExpense.receipt_url && (
                <a href={viewExpense.receipt_url} target="_blank" rel="noreferrer" className="btn btn-secondary" style={{ alignSelf: "flex-start" }}>
                  📎 View Receipt
                </a>
              )}
            </div>
            {viewExpense.status === "Pending" && (
              <div style={{ display: "flex", gap: "0.75rem", marginTop: "1.5rem", justifyContent: "flex-end" }}>
                <button className="btn btn-danger" onClick={() => { handleAction(viewExpense.id, "reject"); setViewExpense(null); }}>Reject</button>
                <button className="btn btn-success" onClick={() => { handleAction(viewExpense.id, "approve"); setViewExpense(null); }}>Approve</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
