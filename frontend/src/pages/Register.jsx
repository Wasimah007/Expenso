import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../utils/api";

const ROLES = [
  { value: "employee", label: "Employee" },
  { value: "manager", label: "Manager" },
  { value: "finance", label: "Finance Dept" },
];

const DEPARTMENTS = [
  "Engineering", "Finance", "Human Resources", "Marketing",
  "Operations", "Sales", "Product", "Legal", "Administration", "Other",
];

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 2-step form
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    confirm_password: "",
    role: "employee",
    department: "",
    manager_email: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined, general: undefined }));
  };

  const validateStep1 = () => {
    const e = {};
    if (!form.full_name.trim()) e.full_name = "Full name is required";
    if (form.full_name.trim().length < 2) e.full_name = "Name must be at least 2 characters";
    if (!form.email.trim()) e.email = "Email is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email address";
    if (!form.password) e.password = "Password is required";
    if (form.password.length < 8) e.password = "Password must be at least 8 characters";
    if (!/(?=.*[A-Z])/.test(form.password)) e.password = "Must contain at least one uppercase letter";
    if (!/(?=.*[0-9])/.test(form.password)) e.password = "Must contain at least one number";
    if (!form.confirm_password) e.confirm_password = "Please confirm your password";
    if (form.password !== form.confirm_password) e.confirm_password = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep2 = () => {
    const e = {};
    if (!form.role) e.role = "Please select a role";
    if (!form.department) e.department = "Please select a department";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (validateStep1()) setStep(2);
  };

  const handleSubmit = async () => {
    if (!validateStep2()) return;
    setLoading(true);
    try {
      await api.post("/auth/register/", {
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: form.role,
        department: form.department,
        manager_email: form.manager_email.trim() || undefined,
      });
      navigate("/login", { state: { registered: true, email: form.email } });
    } catch (err) {
      const data = err.response?.data;
      if (data?.email) {
        setErrors({ general: data.email[0] });
        setStep(1);
      } else {
        setErrors({ general: data?.detail || "Registration failed. Please try again." });
      }
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = (pwd) => {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    if (pwd.length >= 12) score++;
    return score;
  };

  const strength = passwordStrength(form.password);
  const strengthLabels = ["", "Weak", "Fair", "Good", "Strong", "Very Strong"];
  const strengthColors = ["", "#ef4444", "#f59e0b", "#eab308", "#22c55e", "#06b6d4"];

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, var(--cyan-700) 0%, var(--cyan-500) 40%, var(--cyan-300) 100%)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "1.5rem",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Background circles */}
      {[...Array(5)].map((_, i) => (
        <div key={i} style={{
          position: "absolute",
          width: `${180 + i * 100}px`, height: `${180 + i * 100}px`,
          borderRadius: "50%",
          border: "1px solid rgba(255,255,255,0.08)",
          top: `${-5 + i * 10}%`, right: `${-10 + i * 3}%`,
          pointerEvents: "none",
        }} />
      ))}

      <div style={{
        background: "var(--white)",
        borderRadius: "var(--radius-xl)",
        padding: "2.5rem",
        width: "100%",
        maxWidth: 500,
        boxShadow: "0 25px 60px rgba(6,182,212,0.25), 0 8px 24px rgba(0,0,0,0.12)",
        animation: "scaleIn 0.4s ease",
        position: "relative",
        zIndex: 1,
      }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            width: 52, height: 52,
            background: "linear-gradient(135deg, var(--cyan-500), var(--cyan-400))",
            borderRadius: 14, marginBottom: "0.65rem",
            boxShadow: "0 8px 20px rgba(6,182,212,0.35)",
          }}>
            <svg width="26" height="26" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 style={{ fontFamily: "var(--font-heading)", fontSize: "1.6rem", fontWeight: 800, color: "var(--cyan-700)" }}>
            Create Account
          </h1>
          <p style={{ color: "var(--gray-500)", fontSize: "0.85rem", marginTop: "0.2rem" }}>
            Join Expenso — expense management made simple
          </p>
        </div>

        {/* Step indicator */}
        <div style={{ display: "flex", alignItems: "center", gap: "0", marginBottom: "1.75rem" }}>
          {[1, 2].map((s) => (
            <div key={s} style={{ display: "flex", alignItems: "center", flex: s === 1 ? "0 0 auto" : 1 }}>
              <div style={{
                width: 32, height: 32, borderRadius: "50%",
                background: step >= s ? "var(--cyan-500)" : "var(--gray-200)",
                color: step >= s ? "white" : "var(--gray-400)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: 700, fontSize: "0.85rem",
                transition: "all 0.3s",
                flexShrink: 0,
              }}>
                {step > s ? "✓" : s}
              </div>
              {s === 1 && (
                <div style={{
                  flex: 1, height: 3, margin: "0 8px",
                  background: step >= 2 ? "var(--cyan-400)" : "var(--gray-200)",
                  borderRadius: 99, transition: "background 0.3s",
                  minWidth: 60,
                }} />
              )}
            </div>
          ))}
          <div style={{ marginLeft: "auto", display: "flex", gap: "1.5rem" }}>
            <span style={{ fontSize: "0.78rem", color: step === 1 ? "var(--cyan-600)" : "var(--gray-400)", fontWeight: step === 1 ? 700 : 400 }}>Account</span>
            <span style={{ fontSize: "0.78rem", color: step === 2 ? "var(--cyan-600)" : "var(--gray-400)", fontWeight: step === 2 ? 700 : 400 }}>Role & Dept</span>
          </div>
        </div>

        {/* Error banner */}
        {errors.general && (
          <div style={{ background: "#fee2e2", color: "#dc2626", padding: "0.75rem 1rem", borderRadius: "var(--radius-sm)", marginBottom: "1.25rem", fontSize: "0.85rem", display: "flex", gap: "8px" }}>
            ⚠️ {errors.general}
          </div>
        )}

        {/* ── STEP 1: Account Details ── */}
        {step === 1 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
            <div className="form-group">
              <label className="form-label">Full Name <span className="required">*</span></label>
              <input
                className="form-input"
                value={form.full_name}
                onChange={(e) => set("full_name", e.target.value)}
                placeholder="Waseem Ahmad Reegoo"
                autoFocus
              />
              {errors.full_name && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.full_name}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Work Email <span className="required">*</span></label>
              <input
                className="form-input"
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="you@company.com"
              />
              {errors.email && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.email}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Password <span className="required">*</span></label>
              <div style={{ position: "relative" }}>
                <input
                  className="form-input"
                  type={showPass ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                  placeholder="Min 8 chars, 1 uppercase, 1 number"
                  style={{ paddingRight: "2.5rem" }}
                />
                <button type="button" onClick={() => setShowPass(!showPass)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--gray-400)", padding: 0, fontSize: "1rem" }}>
                  {showPass ? "🙈" : "👁"}
                </button>
              </div>
              {/* Password strength bar */}
              {form.password && (
                <div style={{ marginTop: "6px" }}>
                  <div style={{ display: "flex", gap: "4px", marginBottom: "4px" }}>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} style={{
                        flex: 1, height: 4, borderRadius: 99,
                        background: i <= strength ? strengthColors[strength] : "var(--gray-200)",
                        transition: "background 0.3s",
                      }} />
                    ))}
                  </div>
                  <span style={{ fontSize: "0.72rem", color: strengthColors[strength], fontWeight: 600 }}>
                    {strengthLabels[strength]}
                  </span>
                </div>
              )}
              {errors.password && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.password}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password <span className="required">*</span></label>
              <div style={{ position: "relative" }}>
                <input
                  className="form-input"
                  type={showConfirm ? "text" : "password"}
                  value={form.confirm_password}
                  onChange={(e) => set("confirm_password", e.target.value)}
                  placeholder="Re-enter your password"
                  style={{ paddingRight: "2.5rem" }}
                />
                <button type="button" onClick={() => setShowConfirm(!showConfirm)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--gray-400)", padding: 0, fontSize: "1rem" }}>
                  {showConfirm ? "🙈" : "👁"}
                </button>
              </div>
              {form.confirm_password && form.password === form.confirm_password && (
                <span style={{ color: "#16a34a", fontSize: "0.78rem" }}>✓ Passwords match</span>
              )}
              {errors.confirm_password && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.confirm_password}</span>}
            </div>

            <button className="btn btn-primary btn-full btn-lg" onClick={handleNext} style={{ marginTop: "0.25rem" }}>
              Continue →
            </button>
          </div>
        )}

        {/* ── STEP 2: Role & Department ── */}
        {step === 2 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
            <div className="form-group">
              <label className="form-label">Role <span className="required">*</span></label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem" }}>
                {ROLES.map((r) => (
                  <div
                    key={r.value}
                    onClick={() => set("role", r.value)}
                    style={{
                      padding: "0.85rem 0.5rem",
                      border: `2px solid ${form.role === r.value ? "var(--cyan-500)" : "var(--gray-200)"}`,
                      borderRadius: "var(--radius)",
                      textAlign: "center",
                      cursor: "pointer",
                      background: form.role === r.value ? "var(--cyan-50)" : "var(--white)",
                      transition: "all 0.2s",
                    }}
                  >
                    <div style={{ fontSize: "1.3rem", marginBottom: "4px" }}>
                      {r.value === "employee" ? "👤" : r.value === "manager" ? "👔" : "💼"}
                    </div>
                    <div style={{ fontSize: "0.8rem", fontWeight: 600, color: form.role === r.value ? "var(--cyan-700)" : "var(--gray-600)" }}>
                      {r.label}
                    </div>
                  </div>
                ))}
              </div>
              {errors.role && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.role}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Department <span className="required">*</span></label>
              <select className="form-select" value={form.department} onChange={(e) => set("department", e.target.value)}>
                <option value="">Select your department</option>
                {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
              </select>
              {errors.department && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.department}</span>}
            </div>

            {form.role === "employee" && (
              <div className="form-group">
                <label className="form-label">Manager's Email <span style={{ fontWeight: 400, color: "var(--gray-400)" }}>(optional)</span></label>
                <input
                  className="form-input"
                  type="email"
                  value={form.manager_email}
                  onChange={(e) => set("manager_email", e.target.value)}
                  placeholder="manager@company.com"
                />
                <span style={{ fontSize: "0.75rem", color: "var(--gray-400)" }}>
                  If your manager is already registered, link them here
                </span>
              </div>
            )}

            {/* Summary card */}
            <div style={{
              background: "var(--cyan-50)", border: "1.5px solid var(--cyan-100)",
              borderRadius: "var(--radius)", padding: "0.875rem 1rem",
              fontSize: "0.85rem", color: "var(--gray-600)",
            }}>
              <div style={{ fontWeight: 600, color: "var(--cyan-700)", marginBottom: "6px" }}>Account Summary</div>
              <div>📧 {form.email}</div>
              <div>👤 {form.full_name}</div>
            </div>

            <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.25rem" }}>
              <button className="btn btn-secondary" onClick={() => setStep(1)} style={{ flex: "0 0 auto" }}>
                ← Back
              </button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={loading} style={{ flex: 1, justifyContent: "center" }}>
                {loading ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Creating account...</> : "Create Account 🎉"}
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={{ textAlign: "center", marginTop: "1.5rem", fontSize: "0.85rem", color: "var(--gray-500)" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "var(--cyan-600)", fontWeight: 600, textDecoration: "none" }}>
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
