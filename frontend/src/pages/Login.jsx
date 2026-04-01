import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login, loginWithMicrosoft } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const justRegistered = location.state?.registered;
  const prefillEmail = location.state?.email || "";

  const [email, setEmail] = useState(prefillEmail);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [msLoading, setMsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPass, setShowPass] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError("Please enter email and password"); return; }
    setLoading(true); setError("");
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleMicrosoft = () => {
    setMsLoading(true);
    loginWithMicrosoft();
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, var(--cyan-600) 0%, var(--cyan-400) 50%, var(--cyan-200) 100%)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "1rem",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Background decoration */}
      {[...Array(6)].map((_, i) => (
        <div key={i} style={{
          position: "absolute",
          width: `${120 + i * 80}px`, height: `${120 + i * 80}px`,
          borderRadius: "50%",
          border: "1px solid rgba(255,255,255,0.1)",
          top: `${10 + i * 8}%`, left: `${-5 + i * 5}%`,
          pointerEvents: "none",
        }} />
      ))}
      <div style={{
        position: "absolute", right: "5%", bottom: "10%",
        width: 300, height: 300,
        borderRadius: "50%",
        background: "rgba(255,255,255,0.05)",
      }} />

      {/* Card */}
      <div style={{
        background: "var(--white)",
        borderRadius: "var(--radius-xl)",
        padding: "2.5rem",
        width: "100%",
        maxWidth: 420,
        boxShadow: "0 25px 60px rgba(6,182,212,0.25), 0 8px 24px rgba(0,0,0,0.12)",
        animation: "scaleIn 0.4s ease",
        position: "relative",
        zIndex: 1,
      }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 56, height: 56,
            background: "linear-gradient(135deg, var(--cyan-500), var(--cyan-400))",
            borderRadius: 16,
            marginBottom: "0.75rem",
            boxShadow: "0 8px 20px rgba(6,182,212,0.35)",
          }}>
            <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 style={{ fontFamily: "var(--font-heading)", fontSize: "1.75rem", fontWeight: 800, color: "var(--cyan-700)" }}>EXPENSO</h1>
          <p style={{ color: "var(--gray-500)", fontSize: "0.875rem", marginTop: "0.25rem" }}>Sign in to your account</p>
        </div>

        {justRegistered && (
          <div style={{ background: "#dcfce7", color: "#166534", padding: "0.75rem 1rem", borderRadius: "var(--radius-sm)", marginBottom: "1.25rem", fontSize: "0.85rem", display: "flex", gap: "8px", alignItems: "center" }}>
            <span>✅</span> Account created! Sign in below.
          </div>
        )}

        {error && (
          <div style={{ background: "#fee2e2", color: "#dc2626", padding: "0.75rem 1rem", borderRadius: "var(--radius-sm)", marginBottom: "1.25rem", fontSize: "0.85rem", display: "flex", gap: "8px", alignItems: "center" }}>
            <span>⚠️</span> {error}
          </div>
        )}

        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              className="form-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label className="form-label">Password</label>
              <a href="#" style={{ fontSize: "0.8rem", color: "var(--cyan-500)", textDecoration: "none" }}>Forgot password?</a>
            </div>
            <div style={{ position: "relative" }}>
              <input
                className="form-input"
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                style={{ paddingRight: "2.5rem" }}
                autoComplete="current-password"
              />
              <button type="button" onClick={() => setShowPass(!showPass)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--gray-400)", padding: 0 }}>
                {showPass ? "🙈" : "👁"}
              </button>
            </div>
          </div>

          <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading} style={{ marginTop: "0.25rem" }}>
            {loading ? <><span className="spinner" /> Signing in...</> : "Sign In"}
          </button>
        </form>

        <div style={{ display: "flex", alignItems: "center", gap: "1rem", margin: "1.5rem 0" }}>
          <div style={{ flex: 1, height: 1, background: "var(--gray-200)" }} />
          <span style={{ fontSize: "0.8rem", color: "var(--gray-400)", whiteSpace: "nowrap" }}>or continue with</span>
          <div style={{ flex: 1, height: 1, background: "var(--gray-200)" }} />
        </div>

        <button className="btn btn-secondary btn-full" onClick={handleMicrosoft} disabled={msLoading} style={{ gap: "10px", fontSize: "0.9rem" }}>
          {msLoading ? <span className="spinner" style={{ width: 16, height: 16 }} /> : (
            <svg width="20" height="20" viewBox="0 0 21 21">
              <rect x="1" y="1" width="9" height="9" fill="#f25022"/>
              <rect x="11" y="1" width="9" height="9" fill="#7fba00"/>
              <rect x="1" y="11" width="9" height="9" fill="#00a4ef"/>
              <rect x="11" y="11" width="9" height="9" fill="#ffb900"/>
            </svg>
          )}
          Continue with Microsoft
        </button>

        <div style={{ textAlign: "center", marginTop: "1.5rem", fontSize: "0.85rem", color: "var(--gray-500)" }}>
          Don't have an account?{" "}
          <Link to="/register" style={{ color: "var(--cyan-600)", fontWeight: 600, textDecoration: "none" }}>
            Create one
          </Link>
        </div>
      </div>
    </div>
  );
}
