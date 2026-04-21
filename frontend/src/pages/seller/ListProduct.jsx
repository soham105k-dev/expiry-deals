import React, { useState } from "react";
import { createProduct } from "../../services/api";
import { calculateDiscount, tierColors } from "../../utils/discountEngine";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const CATEGORIES = ["dairy", "bakery", "snacks", "beverages", "frozen", "produce", "other"];

export default function ListProduct() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "", description: "", category: "dairy",
    original_price: "", expiry_date: "", quantity_available: "1",
  });
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);

  const discountPreview = form.expiry_date ? calculateDiscount(form.expiry_date) : null;
  const discountedPrice = discountPreview && form.original_price
    ? (parseFloat(form.original_price) * (1 - discountPreview.discountPercent / 100)).toFixed(2)
    : null;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async () => {
    if (!form.name || !form.category || !form.original_price || !form.expiry_date) {
      return toast.error("Please fill in all required fields");
    }
    if (discountPreview && !discountPreview.listable) {
      return toast.error("This product is not eligible for listing. Expiry must be within 10 days.");
    }
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      if (image) formData.append("image", image);
      await createProduct(formData);
      toast.success("Product listed successfully!");
      navigate("/seller");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to list product");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%", padding: "10px 12px",
    border: "1px solid #d1d5db", borderRadius: "8px",
    fontSize: "14px", boxSizing: "border-box", marginBottom: "12px",
  };

  return (
    <div style={{ padding: "32px", maxWidth: "640px", margin: "0 auto" }}>
      <h1>List a product</h1>
      <p style={{ color: "#9ca3af", marginBottom: "24px" }}>
        The discount will be auto-calculated based on the expiry date you enter.
      </p>

      <input name="name" value={form.name} onChange={handleChange}
        placeholder="Product name *" style={inputStyle} />

      <textarea name="description" value={form.description} onChange={handleChange}
        placeholder="Description (optional)"
        rows={3}
        style={{ ...inputStyle, resize: "vertical" }} />

      <select name="category" value={form.category} onChange={handleChange} style={inputStyle}>
        {CATEGORIES.map((c) => (
          <option key={c} value={c} style={{ textTransform: "capitalize" }}>{c}</option>
        ))}
      </select>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
        <input name="original_price" value={form.original_price} onChange={handleChange}
          placeholder="Original price (₹) *" type="number" style={{ ...inputStyle, marginBottom: 0 }} />
        <input name="quantity_available" value={form.quantity_available} onChange={handleChange}
          placeholder="Quantity *" type="number" style={{ ...inputStyle, marginBottom: 0 }} />
      </div>
      <div style={{ height: "12px" }} />

      <div>
        <label style={{ fontSize: "13px", color: "#6b7280", display: "block", marginBottom: "4px" }}>
          Expiry date *
        </label>
        <input name="expiry_date" value={form.expiry_date} onChange={handleChange}
          type="date"
          min={new Date().toISOString().split("T")[0]}
          style={inputStyle} />
      </div>

      {discountPreview && form.original_price && (
        <div style={{
          padding: "16px",
          background: discountPreview.listable
            ? (tierColors[discountPreview.tier]?.bg || "#EAF3DE")
            : "#FCEBEB",
          borderRadius: "10px",
          marginBottom: "16px",
        }}>
          {discountPreview.listable ? (
            <>
              <p style={{ margin: "0 0 4px", fontWeight: "500", color: tierColors[discountPreview.tier]?.text }}>
                {discountPreview.urgencyLabel} — {discountPreview.discountPercent}% discount auto-applied
              </p>
              <p style={{ margin: 0, fontSize: "13px", color: tierColors[discountPreview.tier]?.text }}>
                Listing price: <strong>₹{discountedPrice}</strong>
                <span style={{ marginLeft: "8px", textDecoration: "line-through", opacity: 0.6 }}>₹{form.original_price}</span>
              </p>
            </>
          ) : (
            <p style={{ margin: 0, color: "#791F1F", fontWeight: "500" }}>
              {discountPreview.daysLeft <= 0
                ? "This product has already expired and cannot be listed."
                : "Products expiring in 11+ days are not eligible for this platform."}
            </p>
          )}
        </div>
      )}

      <div style={{ marginBottom: "16px" }}>
        <label style={{ fontSize: "13px", color: "#6b7280", display: "block", marginBottom: "4px" }}>
          Product image (optional)
        </label>
        <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
      </div>

      <button
        onClick={handleSubmit}
        disabled={loading || (discountPreview && !discountPreview.listable)}
        style={{
          width: "100%", padding: "13px",
          background: loading ? "#9ca3af" : "#1D9E75",
          color: "white", border: "none",
          borderRadius: "8px", cursor: "pointer",
          fontSize: "15px", fontWeight: "500",
        }}
      >
        {loading ? "Listing..." : "Publish listing"}
      </button>
    </div>
  );
}