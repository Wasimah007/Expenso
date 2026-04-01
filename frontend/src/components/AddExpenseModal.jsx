import { useState, useRef, useEffect } from "react";
import api from "../utils/api";

const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED", "SGD"];

// Exchange rates to INR (approximate)
const EXCHANGE_RATES = { INR: 1, USD: 83.5, EUR: 90.2, GBP: 105.4, AED: 22.7, SGD: 61.8 };

export default function AddExpenseModal({ onClose, onSuccess }) {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    name: "", category: "", claimAmount: "", currency: "INR",
    amountInINR: "", startDate: "", endDate: "", description: "",
    noReceipt: false,
  });
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const fileRef = useRef();

  // Load categories from API
  useEffect(() => {
    api.get("/categories/").then((res) => {
      setCategories(res.data);
    }).catch(() => {
      // Fallback static list if API fails
      setCategories([
        { id: 1, name: "Office Supplies" }, { id: 2, name: "Travel" },
        { id: 3, name: "Meals & Entertainment" }, { id: 4, name: "Software & Subscriptions" },
        { id: 5, name: "Training & Education" }, { id: 6, name: "Marketing" },
        { id: 7, name: "Equipment" }, { id: 8, name: "Other" },
      ]);
    });
  }, []);

  const set = (k, v) => {
    setForm((f) => {
      const updated = { ...f, [k]: v };
      // Auto-calculate INR when claim amount or currency changes
      if (k === "claimAmount" || k === "currency") {
        const amt = parseFloat(k === "claimAmount" ? v : f.claimAmount) || 0;
        const rate = EXCHANGE_RATES[k === "currency" ? v : f.currency] || 1;
        updated.amountInINR = amt > 0 ? (amt * rate).toFixed(2) : "";
      }
      return updated;
    });
    setErrors((e) => ({ ...e, [k]: undefined, general: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Expense name is required";
    if (form.name.length > 50) e.name = "Max 50 characters";
    if (!form.category) e.category = "Category is required";
    if (!form.claimAmount || isNaN(form.claimAmount)) e.claimAmount = "Valid amount is required";
    if (!form.startDate) e.startDate = "Date is required";
    if (!form.description.trim()) e.description = "Description is required";
    if (form.description.length > 200) e.description = "Max 200 characters";
    if (!form.noReceipt && !receipt) e.receipt = "Upload receipt or check 'Don't have receipt'";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("name", form.name.trim());
      fd.append("category", form.category);          // category ID
      fd.append("claim_amount", form.claimAmount);
      fd.append("currency", form.currency);
      fd.append("amount_inr", form.amountInINR || form.claimAmount);
      fd.append("start_date", form.startDate);        // already YYYY-MM-DD from date input
      if (form.endDate) fd.append("end_date", form.endDate);
      fd.append("description", form.description.trim());
      fd.append("no_receipt", form.noReceipt ? "true" : "false");
      if (receipt) fd.append("receipt", receipt);

      await api.post("/expenses/", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      const data = err.response?.data;
      // Show specific field errors if available
      if (data && typeof data === "object") {
        const fieldErrors = {};
        let hasField = false;
        Object.entries(data).forEach(([key, val]) => {
          fieldErrors[key] = Array.isArray(val) ? val[0] : val;
          hasField = true;
        });
        if (hasField) {
          setErrors(fieldErrors);
        } else {
          setErrors({ general: data?.detail || "Failed to submit expense" });
        }
      } else {
        setErrors({ general: "Failed to submit expense" });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm({ name: "", category: "", claimAmount: "", currency: "INR", amountInINR: "", startDate: "", endDate: "", description: "", noReceipt: false });
    setReceipt(null);
    setErrors({});
  };

  const handleFile = (file) => {
    if (file && file.size > 2 * 1024 * 1024) {
      setErrors((e) => ({ ...e, receipt: "File must be under 2MB" }));
      return;
    }
    setReceipt(file);
    setErrors((e) => ({ ...e, receipt: undefined }));
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-header">
          <h2 className="modal-title">Add New Expense</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {errors.general && (
          <div style={{ background: "#fee2e2", color: "#dc2626", padding: "0.75rem 1rem", borderRadius: "var(--radius-sm)", marginBottom: "1rem", fontSize: "0.875rem" }}>
            {errors.general}
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
          {/* Left column */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div className="form-group">
              <label className="form-label">Expense Name <span className="required">*</span> <span style={{ fontWeight: 400, color: "var(--gray-400)" }}>(Max 50 chars)</span></label>
              <input className="form-input" value={form.name} maxLength={50}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Office Flowers" />
              {errors.name && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.name}</span>}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div className="form-group">
                <label className="form-label">Claim Amount</label>
                <input className="form-input" type="number" min="0" step="0.01"
                  value={form.claimAmount}
                  onChange={(e) => set("claimAmount", e.target.value)}
                  placeholder="0.00" />
                {errors.claim_amount && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.claim_amount}</span>}
                {errors.claimAmount && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.claimAmount}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Currency</label>
                <select className="form-select" value={form.currency} onChange={(e) => set("currency", e.target.value)}>
                  {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Amount in INR
                {form.currency !== "INR" && form.claimAmount && (
                  <span style={{ fontWeight: 400, color: "var(--cyan-500)", marginLeft: 8, fontSize: "0.78rem" }}>
                    (auto-calculated)
                  </span>
                )}
              </label>
              <input className="form-input" type="number" min="0" step="0.01"
                value={form.amountInINR}
                onChange={(e) => set("amountInINR", e.target.value)}
                placeholder="Auto-calculated or enter manually" />
              {errors.amount_inr && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.amount_inr}</span>}
            </div>

            {/* Upload */}
            <div className="form-group">
              <label className="form-label">Upload Receipt</label>
              <div className="upload-area"
                onClick={() => !form.noReceipt && fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); if (!form.noReceipt) handleFile(e.dataTransfer.files[0]); }}
                style={{ opacity: form.noReceipt ? 0.4 : 1, cursor: form.noReceipt ? "not-allowed" : "pointer" }}
              >
                <div style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>📎</div>
                <p style={{ fontSize: "0.85rem", color: "var(--gray-600)" }}>Drag & drop or click to upload</p>
                <p style={{ fontSize: "0.75rem", color: "var(--gray-400)" }}>Max 2MB · PDF, PNG, JPG</p>
                {receipt && (
                  <p style={{ marginTop: "0.5rem", fontSize: "0.8rem", color: "var(--cyan-600)", fontWeight: 600 }}>
                    ✓ {receipt.name}
                  </p>
                )}
                <button className="btn btn-secondary btn-sm" style={{ marginTop: "0.75rem" }} type="button"
                  disabled={form.noReceipt}>
                  Upload
                </button>
                <input ref={fileRef} type="file" hidden accept="image/*,application/pdf"
                  onChange={(e) => handleFile(e.target.files[0])} />
              </div>
              {errors.receipt && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.receipt}</span>}
            </div>

            <label className="checkbox-label">
              <input type="checkbox" checked={form.noReceipt}
                onChange={(e) => {
                  set("noReceipt", e.target.checked);
                  if (e.target.checked) setReceipt(null);
                  setErrors((err) => ({ ...err, receipt: undefined }));
                }} />
              Don't have Receipt
            </label>
          </div>

          {/* Right column */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-select" value={form.category} onChange={(e) => set("category", e.target.value)}>
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {errors.category && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.category}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Date of Expense <span className="required">*</span></label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <input className="form-input" type="date" value={form.startDate}
                    onChange={(e) => set("startDate", e.target.value)} />
                  {errors.startDate && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.startDate}</span>}
                  {errors.start_date && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.start_date}</span>}
                </div>
                <input className="form-input" type="date" value={form.endDate}
                  onChange={(e) => set("endDate", e.target.value)}
                  placeholder="End date if applicable" />
              </div>
            </div>

            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">
                Description <span className="required">*</span>{" "}
                <span style={{ fontWeight: 400, color: "var(--gray-400)" }}>(Max 200 chars)</span>
              </label>
              <textarea className="form-textarea" style={{ minHeight: 140 }}
                value={form.description} maxLength={200}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Enter Expense Description" />
              <div style={{ textAlign: "right", fontSize: "0.75rem", color: "var(--gray-400)" }}>
                {form.description.length}/200
              </div>
              {errors.description && <span style={{ color: "#dc2626", fontSize: "0.78rem" }}>{errors.description}</span>}
            </div>

            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end", marginTop: "auto" }}>
              <button className="btn btn-secondary" onClick={handleReset} disabled={loading}>Reset</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
                {loading
                  ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Submitting...</>
                  : "Submit Expense"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
