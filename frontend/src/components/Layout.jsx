import { useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AddExpenseModal from "./AddExpenseModal";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showAddExpense, setShowAddExpense] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--gray-50)" }}>
      {/* Navbar */}
      <nav style={{
        background: "var(--white)",
        borderBottom: "1.5px solid var(--cyan-100)",
        boxShadow: "var(--shadow-sm)",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <div style={{ maxWidth: 1400, margin: "0 auto", padding: "0 1.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 64 }}>
            {/* Logo */}
            <div style={{ display: "flex", alignItems: "center", gap: "2rem" }}>
              <span style={{
                fontFamily: "var(--font-heading)",
                fontSize: "1.4rem",
                fontWeight: 800,
                color: "var(--cyan-600)",
                letterSpacing: "-0.02em",
              }}>
                Expenso
              </span>
              {/* Nav links */}
              <div style={{ display: "flex", gap: "0.25rem" }}>
                {[
                  { to: "/", label: "Home" },
                  { to: "/approvals", label: "Approvals" },
                  { to: "/my-team", label: "My Team" },
                  { to: "/profile", label: "Profile" },
                ].map(({ to, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === "/"}
                    style={({ isActive }) => ({
                      padding: "6px 14px",
                      borderRadius: "var(--radius-sm)",
                      fontSize: "0.9rem",
                      fontWeight: isActive ? 600 : 400,
                      color: isActive ? "var(--cyan-600)" : "var(--gray-600)",
                      background: isActive ? "var(--cyan-50)" : "transparent",
                      textDecoration: "none",
                      transition: "all 0.2s",
                    })}
                  >
                    {label}
                  </NavLink>
                ))}
              </div>
            </div>

            {/* Right side */}
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <button className="btn btn-primary" onClick={() => setShowAddExpense(true)}>
                <span>+</span> Add Expense
              </button>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)" }}>
                  {user?.full_name || user?.email}
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--cyan-500)" }}>
                  {user?.role || "Employee"}
                </div>
              </div>
            </div>
          </div>
          {/* Sub-bar */}
          <div style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            padding: "4px 0 8px",
            fontSize: "0.78rem", color: "var(--gray-500)",
          }}>
            <span>Logged in as: <strong style={{ color: "var(--cyan-600)" }}>{user?.role || "Employee"}</strong></span>
            <span>{user?.full_name} · {user?.email}</span>
          </div>
        </div>
      </nav>

      {/* Page content */}
      <main style={{ maxWidth: 1400, margin: "0 auto", padding: "2rem 1.5rem" }}>
        <Outlet />
      </main>

      {showAddExpense && (
        <AddExpenseModal
          onClose={() => setShowAddExpense(false)}
          onSuccess={() => {
            setShowAddExpense(false);
            // Dispatch a custom event so Home page refreshes
            window.dispatchEvent(new Event("expense-added"));
          }}
        />
      )}
    </div>
  );
}
