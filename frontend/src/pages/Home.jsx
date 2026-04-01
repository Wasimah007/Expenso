import { useState, useEffect } from "react";
import api from "../utils/api";

const TIME_FILTERS = ["12 months", "30 days", "7 days", "24 hours"];
const STATUS_FILTERS = ["All", "Pending", "Approved", "Rejected"];

function MiniLineChart({ data }) {
  const w = 600, h = 160, padX = 20, padY = 24;

  // Always show even if data is empty or all zeros
  if (!data || data.length === 0) {
    return (
      <div className="chart-area" style={{ height: 200, padding: "1rem" }}>
        <span style={{ color: "var(--gray-400)", fontSize: "0.85rem" }}>No spending data yet</span>
      </div>
    );
  }

  const values = data.map((d) => d.value);
  const maxVal = Math.max(...values);
  const minVal = 0; // always anchor to 0

  // If all values are 0, draw a flat baseline
  const range = maxVal - minVal || 1;

  const pts = data.map((d, i) => {
    const x = padX + (i / (data.length - 1)) * (w - padX * 2);
    const y = h - padY - ((d.value - minVal) / range) * (h - padY * 2);
    return { x, y, ...d };
  });

  const polylinePoints = pts.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPoints = `${pts[0].x},${h - padY} ${polylinePoints} ${pts[pts.length - 1].x},${h - padY}`;

  // X-axis labels — show every 2nd month to avoid overlap
  const labelStep = data.length > 6 ? 2 : 1;

  // Y-axis: show max and mid
  const yMid = maxVal / 2;
  const fmt = (v) => v >= 1000 ? `₹${(v/1000).toFixed(1)}k` : `₹${v}`;

  return (
    <div style={{ padding: "0.5rem 0.75rem 0", position: "relative" }}>
      <svg width="100%" viewBox={`0 0 ${w} ${h + 28}`} style={{ overflow: "visible" }}>
        <defs>
          <linearGradient id="chartGrad" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.25"/>
            <stop offset="100%" stopColor="#06b6d4" stopOpacity="0"/>
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const yg = padY + t * (h - padY * 2);
          return (
            <line key={i} x1={padX} y1={yg} x2={w - padX} y2={yg}
              stroke="#e0f2fe" strokeWidth="1" strokeDasharray={t === 1 ? "0" : "4,4"} />
          );
        })}

        {/* Y-axis labels */}
        {maxVal > 0 && (
          <>
            <text x={padX - 4} y={padY + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{fmt(maxVal)}</text>
            <text x={padX - 4} y={padY + (h - padY * 2) / 2 + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{fmt(yMid)}</text>
          </>
        )}
        <text x={padX - 4} y={h - padY + 4} textAnchor="end" fontSize="10" fill="#94a3b8">₹0</text>

        {/* Area fill */}
        <polygon points={areaPoints} fill="url(#chartGrad)" />

        {/* Line */}
        <polyline points={polylinePoints} fill="none"
          stroke="#06b6d4" strokeWidth="2.5"
          strokeLinejoin="round" strokeLinecap="round" />

        {/* Data points — only show non-zero or last point */}
        {pts.map((p, i) => (
          p.value > 0 || i === pts.length - 1 ? (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="5" fill="white" stroke="#06b6d4" strokeWidth="2" />
              {p.value > 0 && (
                <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="10" fill="#0e7490" fontWeight="600">
                  {fmt(p.value)}
                </text>
              )}
            </g>
          ) : null
        ))}

        {/* X-axis month labels */}
        {pts.map((p, i) => (
          i % labelStep === 0 ? (
            <text key={i} x={p.x} y={h + 14} textAnchor="middle"
              fontSize="10" fill="#94a3b8">
              {p.month?.slice(0, 3)}
            </text>
          ) : null
        ))}
      </svg>
    </div>
  );
}

export default function Home() {
  const [stats, setStats] = useState({ pending: 0, paid: 0, rejected: 0, commonCategory: "—", avgApprovalDays: 0 });
  const [expenses, setExpenses] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [timeFilter, setTimeFilter] = useState("12 months");
  const [statusFilter, setStatusFilter] = useState("All");
  const [disputeTimeFilter, setDisputeTimeFilter] = useState("12 months");
  const [disputeStatus, setDisputeStatus] = useState("");
  const [disputeType, setDisputeType] = useState("");
  const [chartData, setChartData] = useState([]);
  const [latestExpense, setLatestExpense] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, [timeFilter, statusFilter]);

  // Refresh when a new expense is added from the navbar button
  useEffect(() => {
    const handler = () => fetchData();
    window.addEventListener("expense-added", handler);
    return () => window.removeEventListener("expense-added", handler);
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const statusParam = statusFilter !== "All" ? statusFilter.toLowerCase() : "";
      const [statsRes, expensesRes, chartRes, disputesRes] = await Promise.all([
        api.get("/expenses/stats/"),
        api.get("/expenses/", { params: { time_filter: timeFilter, ...(statusParam && { status: statusParam }) } }),
        api.get("/expenses/chart/", { params: { time_filter: timeFilter } }),
        api.get("/disputes/", { params: { time_filter: disputeTimeFilter } }).catch(() => ({ data: [] })),
      ]);
      setStats(statsRes.data || { pending: 0, paid: 0, rejected: 0, commonCategory: "—", avgApprovalDays: 0, policyCompliance: 100 });
      const expList = expensesRes.data.results || expensesRes.data || [];
      setExpenses(expList);
      setChartData(chartRes.data || []);
      setDisputes(disputesRes.data.results || disputesRes.data || []);
      if (expList.length > 0) setLatestExpense(expList[0]);
    } catch (err) {
      console.error("Failed to load dashboard:", err?.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  };

  const APPROVAL_STEPS = ["Manager", "Finance Dept", "Payment Release"];

  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      {/* My Expense Data */}
      <div>
        <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.15rem", fontWeight: 700, color: "var(--gray-800)", marginBottom: "1rem" }}>
          My Expense Data
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "1rem" }}>
          {[
            { label: "Pending", value: stats.pending, icon: "⏳", color: "#854d0e", bg: "#fef9c3" },
            { label: "Paid", value: stats.paid, icon: "✅", color: "var(--cyan-700)", bg: "var(--cyan-50)" },
            { label: "Rejected", value: stats.rejected, icon: "❌", color: "#991b1b", bg: "#fee2e2" },
            { label: "Common Category", value: stats.commonCategory, icon: "📂", color: "var(--gray-700)", bg: "var(--gray-50)", sub: "Expenditure" },
            { label: "Avg Approval Time", value: `${stats.avgApprovalDays} days`, icon: "⏱", color: "var(--cyan-600)", bg: "var(--cyan-50)", sub: "Your claims are usually approved" },
          ].map((s, i) => (
            <div key={i} className="stat-card" style={{ animationDelay: `${i * 0.06}s` }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.5rem" }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: s.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1rem" }}>{s.icon}</div>
                <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--gray-500)", textTransform: "uppercase", letterSpacing: "0.04em" }}>{s.label}</span>
              </div>
              {s.sub && <div style={{ fontSize: "0.72rem", color: "var(--gray-400)", marginBottom: "0.2rem" }}>{s.sub}</div>}
              <div style={{ fontSize: "1.35rem", fontWeight: 700, color: s.color, fontFamily: "var(--font-heading)" }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Main section */}
      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: "1.5rem" }}>
        {/* Left: Latest + Compliance */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {/* Latest Reimbursement */}
          <div className="section-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--gray-400)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>Latest Reimbursement Request</div>
                <div style={{ fontSize: "0.82rem", color: "var(--gray-500)", marginTop: "2px" }}>{latestExpense?.submission_date?.slice(0, 10) || "—"}</div>
              </div>
              {latestExpense && <span className="badge badge-approved">{latestExpense.status}</span>}
            </div>
            {latestExpense ? (
              <>
                <div style={{ fontWeight: 600, color: "var(--gray-800)", marginBottom: "0.75rem" }}>{latestExpense.name}</div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "0.75rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", background: "var(--cyan-50)", border: "1.5px solid var(--cyan-100)", borderRadius: "var(--radius-sm)", padding: "6px 10px" }}>
                    <span style={{ fontSize: "1rem" }}>₹</span>
                    <span style={{ fontWeight: 700, color: "var(--cyan-700)" }}>{latestExpense.amount_inr}</span>
                  </div>
                  <div style={{ background: "var(--gray-50)", border: "1.5px solid var(--gray-200)", borderRadius: "var(--radius-sm)", padding: "6px 10px", fontSize: "1.1rem", cursor: "pointer" }}>≡</div>
                </div>
                <div style={{ fontSize: "0.82rem", color: "var(--gray-500)", marginBottom: "1rem" }}>{latestExpense.category}</div>
                {/* Approval pipeline */}
                <div style={{ display: "flex", alignItems: "flex-start", gap: "0", marginTop: "0.5rem" }}>
                  {APPROVAL_STEPS.map((step, i) => {
                    const isApproved = (latestExpense.approvals_count || 0) > i;
                    const isRejected = latestExpense.status === "rejected" && !isApproved && i === 0;
                    // determine color: green=approved, red=rejected or current pending, gray=future
                    const isCurrent = !isApproved && !isRejected && i === (latestExpense.approvals_count || 0);
                    const bg = isApproved ? "#16a34a" : isRejected ? "#dc2626" : isCurrent ? "#ef4444" : "#e2e8f0";
                    const textColor = (isApproved || isRejected || isCurrent) ? "white" : "#94a3b8";
                    const label = isApproved ? "✓" : isRejected ? "✕" : i + 1;
                    return (
                      <div key={step} style={{ flex: 1, textAlign: "center", position: "relative" }}>
                        {/* Connector line */}
                        {i > 0 && (
                          <div style={{
                            position: "absolute", top: 15, left: 0, right: "50%",
                            height: 3, zIndex: 0,
                            background: isApproved ? "#16a34a" : "#e2e8f0",
                            transition: "background 0.4s",
                          }} />
                        )}
                        {i < APPROVAL_STEPS.length - 1 && (
                          <div style={{
                            position: "absolute", top: 15, left: "50%", right: 0,
                            height: 3, zIndex: 0,
                            background: (latestExpense.approvals_count || 0) > i + 1 ? "#16a34a" : "#e2e8f0",
                            transition: "background 0.4s",
                          }} />
                        )}
                        <div style={{
                          width: 32, height: 32, borderRadius: "50%",
                          background: bg,
                          margin: "0 auto 6px",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: isApproved || isRejected ? "0.9rem" : "0.75rem",
                          color: textColor, fontWeight: 700,
                          position: "relative", zIndex: 1,
                          boxShadow: isCurrent ? "0 0 0 3px rgba(239,68,68,0.2)" : isApproved ? "0 0 0 3px rgba(22,163,74,0.15)" : "none",
                          transition: "all 0.4s",
                        }}>
                          {label}
                        </div>
                        <div style={{ fontSize: "0.66rem", color: isApproved ? "#16a34a" : isCurrent ? "#ef4444" : "var(--gray-400)", fontWeight: isCurrent || isApproved ? 600 : 400, lineHeight: 1.3 }}>
                          {step}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="empty-state" style={{ padding: "1.5rem 0" }}>
                <p>No expense requests yet</p>
              </div>
            )}
          </div>

          {/* Team Policy Compliance */}
          <div className="section-card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: "0.78rem", color: "var(--gray-500)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.75rem" }}>Team Policy Compliance</div>
            <div style={{ position: "relative", width: 100, height: 100, margin: "0 auto 0.75rem" }}>
              <svg viewBox="0 0 36 36" style={{ transform: "rotate(-90deg)", width: "100%", height: "100%" }}>
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--gray-100)" strokeWidth="3.5" />
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--cyan-400)" strokeWidth="3.5"
                  strokeDasharray={`${stats.policyCompliance || 100} ${100 - (stats.policyCompliance || 100)}`}
                  strokeLinecap="round" style={{ transition: "stroke-dasharray 1s ease" }}
                />
              </svg>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-heading)", fontSize: "1.3rem", fontWeight: 800, color: "var(--cyan-600)" }}>
                {stats.policyCompliance || 100}%
              </div>
            </div>
            <div style={{ fontSize: "0.85rem", color: "var(--cyan-600)", fontWeight: 600 }}>within policy</div>
          </div>
        </div>

        {/* Right: All Activity + Chart */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {/* All Activity */}
          <div className="section-card">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.25rem", flexWrap: "wrap", gap: "0.75rem" }}>
              <h3 style={{ fontFamily: "var(--font-heading)", fontSize: "1rem", fontWeight: 700 }}>All Activity</h3>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
                <select className="form-select" style={{ width: "auto", padding: "5px 28px 5px 10px" }} value={timeFilter} onChange={(e) => setTimeFilter(e.target.value)}>
                  {TIME_FILTERS.map((f) => <option key={f}>{f}</option>)}
                </select>
                <div className="time-filters">
                  {STATUS_FILTERS.map((s) => (
                    <button key={s} className={`time-pill ${statusFilter === s ? "active" : ""}`} onClick={() => setStatusFilter(s)}>{s}</button>
                  ))}
                </div>
              </div>
            </div>
            {loading ? (
              <div style={{ textAlign: "center", padding: "2rem", color: "var(--gray-400)" }}>
                <span className="spinner" style={{ width: 24, height: 24 }} />
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="expenso-table">
                  <thead>
                    <tr>
                      <th>Expense Report</th>
                      <th>Description</th>
                      <th>Category</th>
                      <th>Submission Date</th>
                      <th>Amount (INR)</th>
                      <th>Usage Limit</th>
                      <th>Approvals</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expenses.length === 0 ? (
                      <tr><td colSpan={8}><div className="empty-state"><p>No expenses found for selected filters.</p></div></td></tr>
                    ) : expenses.map((exp) => (
                      <tr key={exp.id}>
                        <td style={{ fontWeight: 500 }}>{exp.name?.length > 12 ? exp.name.slice(0, 12) + "…" : exp.name}</td>
                        <td style={{ color: "var(--gray-500)" }}>{exp.description?.slice(0, 20)}</td>
                        <td>{exp.category}</td>
                        <td>{exp.submission_date?.slice(0, 10)}</td>
                        <td style={{ fontWeight: 600, color: "var(--cyan-700)" }}>₹ {exp.amount_inr}</td>
                        <td>₹ {exp.usage_limit || "—"}</td>
                        <td>
                          <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                            {[...Array(3)].map((_, i) => {
                              const approved = (exp.approvals_count || 0) > i;
                              const rejected = exp.status === "rejected" && i === 0 && !approved;
                              const isCurrent = !approved && !rejected && i === (exp.approvals_count || 0);
                              const STEP_LABELS = ["M", "F", "P"];
                              return (
                                <div key={i} title={["Manager", "Finance", "Payment"][i]}
                                  style={{
                                    width: 22, height: 22, borderRadius: "50%",
                                    background: approved ? "#16a34a" : rejected ? "#dc2626" : isCurrent ? "#ef4444" : "#e2e8f0",
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    fontSize: "0.6rem", color: (approved || rejected || isCurrent) ? "white" : "#94a3b8",
                                    fontWeight: 700,
                                    boxShadow: isCurrent ? "0 0 0 2px rgba(239,68,68,0.3)" : "none",
                                    transition: "all 0.3s",
                                  }}>
                                  {approved ? "✓" : rejected ? "✕" : STEP_LABELS[i]}
                                </div>
                              );
                            })}
                          </div>
                        </td>
                        <td>
                          <button className="btn btn-secondary btn-sm">View</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Spending Chart */}
          <div className="section-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
              <h3 style={{ fontFamily: "var(--font-heading)", fontSize: "1rem", fontWeight: 700 }}>Spending Trend</h3>
              {chartData.length > 0 && (
                <span style={{ fontSize: "0.78rem", color: "var(--gray-400)" }}>
                  Total: ₹{chartData.reduce((s, d) => s + d.value, 0).toLocaleString("en-IN")}
                </span>
              )}
            </div>
            <MiniLineChart data={chartData} />
          </div>
        </div>
      </div>

      {/* Active Disputes */}
      <div className="section-card">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.25rem", flexWrap: "wrap", gap: "0.75rem" }}>
          <h3 style={{ fontFamily: "var(--font-heading)", fontSize: "1rem", fontWeight: 700 }}>Active Disputes</h3>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
            <select className="form-select" style={{ width: "auto", padding: "5px 28px 5px 10px" }} value={disputeTimeFilter} onChange={(e) => setDisputeTimeFilter(e.target.value)}>
              {TIME_FILTERS.map((f) => <option key={f}>{f}</option>)}
            </select>
            <select className="form-select" style={{ width: "auto", padding: "5px 28px 5px 10px" }} value={disputeStatus} onChange={(e) => setDisputeStatus(e.target.value)}>
              <option value="">Select Status</option>
              <option>Pending</option><option>Resolved</option><option>Closed</option>
            </select>
            <select className="form-select" style={{ width: "auto", padding: "5px 28px 5px 10px" }} value={disputeType} onChange={(e) => setDisputeType(e.target.value)}>
              <option value="">Select Type</option>
              <option>Amount</option><option>Category</option><option>Policy</option>
            </select>
          </div>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="expenso-table">
            <thead>
              <tr>
                <th>Dispute Item</th>
                <th>Type</th>
                <th>Category</th>
                <th>Dispute Raised On</th>
                <th>Amount</th>
                <th>Rejected By</th>
                <th>Rejection Reason</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {disputes.length === 0 ? (
                <tr><td colSpan={9}><div className="empty-state"><p>No disputes found for the selected filters.</p></div></td></tr>
              ) : disputes.map((d) => (
                <tr key={d.id}>
                  <td style={{ fontWeight: 500 }}>{d.expense_name}</td>
                  <td>{d.type}</td>
                  <td>{d.category}</td>
                  <td>{d.raised_on?.slice(0, 10)}</td>
                  <td style={{ fontWeight: 600, color: "var(--cyan-700)" }}>₹ {d.amount}</td>
                  <td>{d.rejected_by}</td>
                  <td style={{ maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.rejection_reason}</td>
                  <td><span className={`badge badge-${d.status?.toLowerCase()}`}>{d.status}</span></td>
                  <td><button className="btn btn-secondary btn-sm">View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
