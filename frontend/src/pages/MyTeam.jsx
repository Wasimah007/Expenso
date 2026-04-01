import { useState, useEffect, useCallback } from "react";
import api from "../utils/api";

export default function MyTeam() {
  const [search, setSearch] = useState("");
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Debounce
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => { fetchTeam(); }, [debouncedSearch]);

  const fetchTeam = async () => {
    setLoading(true);
    try {
      const res = await api.get("/team/", { params: { search: debouncedSearch } });
      setMembers(res.data.results || res.data);
    } catch (err) {
      console.error("Failed to load team:", err);
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name) => name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?";
  const statusColor = { Approved: "var(--cyan-500)", Pending: "#f59e0b", Rejected: "#ef4444" };

  return (
    <div className="fade-in">
      <div className="section-card">
        {/* Search */}
        <div className="search-wrap" style={{ marginBottom: "1.75rem" }}>
          <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            className="form-input search-input"
            placeholder="Search Team Members..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ fontSize: "1rem", height: 52, borderRadius: "var(--radius)" }}
          />
          {loading && <span className="spinner" style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)" }} />}
        </div>

        {/* Table */}
        <div style={{ overflowX: "auto" }}>
          <table className="expenso-table">
            <thead>
              <tr>
                <th>Employee Name</th>
                <th>Submission Date</th>
                <th>Total Amount</th>
                <th>Expense Name</th>
                <th>Current Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {!loading && members.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">
                      <svg width="48" height="48" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <p>{search ? "No team members match your search." : "No team members found."}</p>
                    </div>
                  </td>
                </tr>
              ) : members.map((m) => (
                <tr key={m.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <div style={{
                        width: 36, height: 36, borderRadius: "50%",
                        background: "linear-gradient(135deg, var(--cyan-400), var(--cyan-600))",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        color: "white", fontWeight: 700, fontSize: "0.85rem", flexShrink: 0,
                      }}>
                        {getInitials(m.employee_name)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{m.employee_name}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--gray-400)" }}>{m.employee_email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{m.submission_date?.slice(0, 10)}</td>
                  <td style={{ fontWeight: 600, color: "var(--cyan-700)" }}>₹ {m.total_amount?.toLocaleString()}</td>
                  <td>{m.expense_name}</td>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: statusColor[m.current_status] || "var(--gray-300)" }} />
                      <span className={`badge badge-${m.current_status?.toLowerCase()}`}>{m.current_status}</span>
                    </div>
                  </td>
                  <td>
                    <button className="btn btn-secondary btn-sm">View Details</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Team Disputes */}
      <div className="section-card" style={{ marginTop: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.25rem", flexWrap: "wrap", gap: "0.75rem" }}>
          <h3 style={{ fontFamily: "var(--font-heading)", fontSize: "1rem", fontWeight: 700 }}>Team Disputes</h3>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
            <select className="form-select" style={{ width: "auto", padding: "5px 28px 5px 10px" }}>
              <option>Date</option>
            </select>
            <select className="form-select" style={{ width: "auto", padding: "5px 28px 5px 10px" }}>
              <option value="">Select Status</option>
              <option>Pending</option><option>Resolved</option>
            </select>
            <select className="form-select" style={{ width: "auto", padding: "5px 28px 5px 10px" }}>
              <option value="">Select Type</option>
              <option>Amount</option><option>Category</option>
            </select>
            {["12 Months", "30 days", "7 days", "24 hours"].map((f) => (
              <button key={f} className="time-pill">{f}</button>
            ))}
          </div>
        </div>
        <table className="expenso-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Expense Name</th>
              <th>Category</th>
              <th>Raise On</th>
              <th>Amount</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={6}>
                <div className="empty-state"><p>No disputes found for the selected Pending status.</p></div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
