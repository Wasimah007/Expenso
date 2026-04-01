import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../utils/api";

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [notifications, setNotifications] = useState({ email: true, push: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => { fetchProfile(); }, []);

  const fetchProfile = async () => {
    try {
      const res = await api.get("/profile/");
      setProfile(res.data);
      setNotifications({ email: res.data.email_notifications, push: res.data.push_notifications });
    } catch (err) {
      console.error("Failed to load profile:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await api.patch("/profile/", { ...profile, email_notifications: notifications.email, push_notifications: notifications.push });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      alert("Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const getInitials = (name) => name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?";

  return (
    <div className="fade-in" style={{ maxWidth: 780, margin: "0 auto" }}>
      <div className="section-card">
        <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.25rem" }}>Profile Settings</h2>
        <p style={{ color: "var(--gray-500)", fontSize: "0.875rem", marginBottom: "2rem" }}>Manage your account preferences</p>

        {/* Profile Info */}
        <div style={{ marginBottom: "2rem" }}>
          <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--cyan-600)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "1rem" }}>Profile Information</div>
          <div style={{
            display: "flex", alignItems: "center", gap: "1.25rem",
            padding: "1.25rem", background: "var(--cyan-50)", borderRadius: "var(--radius)",
            border: "1.5px solid var(--cyan-100)", marginBottom: "1rem",
          }}>
            <div style={{
              width: 60, height: 60, borderRadius: "50%",
              background: "linear-gradient(135deg, var(--cyan-400), var(--cyan-600))",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "white", fontWeight: 800, fontSize: "1.3rem", flexShrink: 0,
              boxShadow: "0 4px 12px rgba(6,182,212,0.35)",
            }}>
              {getInitials(user?.full_name)}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: "1.1rem", color: "var(--gray-800)" }}>{user?.full_name}</div>
              <div style={{ color: "var(--gray-500)", fontSize: "0.875rem" }}>{user?.email}</div>
              <div style={{ marginTop: "4px" }}>
                <span className="badge" style={{ background: "var(--cyan-100)", color: "var(--cyan-700)" }}>{user?.role || "Employee"}</span>
              </div>
            </div>
          </div>

          <div style={{
            background: "var(--white)", border: "1.5px solid var(--gray-200)",
            borderRadius: "var(--radius)", overflow: "hidden",
          }}>
            <div
              style={{ padding: "1rem 1.25rem", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", transition: "background 0.15s" }}
              onClick={() => {/* Open account info modal */}}
              onMouseEnter={(e) => e.currentTarget.style.background = "var(--cyan-50)"}
              onMouseLeave={(e) => e.currentTarget.style.background = ""}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "1.1rem" }}>👤</span>
                <span style={{ fontWeight: 500 }}>Account Information</span>
              </div>
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="var(--gray-400)" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </div>

        {/* Notification Settings */}
        <div style={{ marginBottom: "2rem" }}>
          <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--cyan-600)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "1rem" }}>Notification Settings</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {[
              { key: "email", label: "Email Notifications", icon: "📧", desc: "Receive expense updates via email" },
              { key: "push", label: "Push Notifications", icon: "🔔", desc: "Get real-time alerts on your device" },
            ].map(({ key, label, icon, desc }) => (
              <div key={key} style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "1rem 1.25rem", background: "var(--white)",
                border: "1.5px solid var(--gray-200)", borderRadius: "var(--radius)",
                transition: "border-color 0.2s",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span style={{ fontSize: "1.1rem" }}>{icon}</span>
                  <div>
                    <div style={{ fontWeight: 500 }}>{label}</div>
                    <div style={{ fontSize: "0.78rem", color: "var(--gray-400)" }}>{desc}</div>
                  </div>
                </div>
                <button
                  className={`toggle ${notifications[key] ? "active" : ""}`}
                  onClick={() => setNotifications((n) => ({ ...n, [key]: !n[key] }))}
                />
              </div>
            ))}
          </div>
        </div>

        {/* App Section */}
        <div style={{ marginBottom: "2rem" }}>
          <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--cyan-600)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "1rem" }}>App</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {[
              { icon: "🔒", label: "Privacy Policy" },
              { icon: "💬", label: "Support" },
            ].map(({ icon, label }) => (
              <div key={label} style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "1rem 1.25rem", background: "var(--white)",
                border: "1.5px solid var(--gray-200)", borderRadius: "var(--radius)",
                cursor: "pointer", transition: "all 0.15s",
              }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "var(--cyan-50)"; e.currentTarget.style.borderColor = "var(--cyan-200)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = ""; e.currentTarget.style.borderColor = ""; }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span style={{ fontSize: "1.1rem" }}>{icon}</span>
                  <span style={{ fontWeight: 500 }}>{label}</span>
                </div>
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="var(--gray-400)" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </div>
            ))}
          </div>
        </div>

        {/* Save button */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button
            style={{
              display: "flex", alignItems: "center", gap: "10px",
              padding: "1rem 1.25rem", background: "var(--white)",
              border: "1.5px solid #fee2e2", borderRadius: "var(--radius)",
              cursor: "pointer", color: "#dc2626", fontWeight: 600, fontSize: "0.9rem",
              width: "100%", transition: "all 0.15s",
            }}
            onClick={() => setShowLogoutConfirm(true)}
            onMouseEnter={(e) => { e.currentTarget.style.background = "#fee2e2"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = ""; }}
          >
            <span style={{ fontSize: "1.1rem" }}>🚪</span> Logout
          </button>
        </div>

        {saved && (
          <div style={{ marginTop: "1rem", padding: "0.75rem 1rem", background: "#dcfce7", color: "#166534", borderRadius: "var(--radius-sm)", fontSize: "0.875rem", display: "flex", gap: "8px" }}>
            ✅ Settings saved successfully
          </div>
        )}
      </div>

      {/* Logout Confirm */}
      {showLogoutConfirm && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowLogoutConfirm(false)}>
          <div className="modal-box" style={{ maxWidth: 420, textAlign: "center" }}>
            <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🚪</div>
            <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.2rem", marginBottom: "0.5rem" }}>Confirm Logout</h2>
            <p style={{ color: "var(--gray-500)", fontSize: "0.9rem", marginBottom: "1.5rem" }}>Are you sure you want to sign out of Expenso?</p>
            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
              <button className="btn btn-secondary" onClick={() => setShowLogoutConfirm(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleLogout}>Yes, Logout</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
