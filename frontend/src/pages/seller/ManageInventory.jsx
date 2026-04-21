import React, { useState, useEffect } from "react";
import { getSellerProducts, updateProduct, deleteProduct } from "../../services/api";
import toast from "react-hot-toast";

export default function ManageInventory() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    getSellerProducts()
      .then((r) => setProducts(r.data.products || []))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleToggle = async (product) => {
    try {
      await updateProduct(product.id, { is_active: !product.is_active });
      toast.success(product.is_active ? "Listing paused" : "Listing activated");
      load();
    } catch {
      toast.error("Failed to update listing");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this listing?")) return;
    try {
      await deleteProduct(id);
      toast.success("Listing deleted");
      load();
    } catch {
      toast.error("Delete failed");
    }
  };

  if (loading) return <p style={{ padding: "32px", color: "#9ca3af" }}>Loading inventory...</p>;

  return (
    <div style={{ padding: "32px", maxWidth: "900px", margin: "0 auto" }}>
      <h1 style={{ marginBottom: "24px" }}>My listings</h1>

      {products.length === 0 ? (
        <p style={{ color: "#9ca3af" }}>No products listed yet.</p>
      ) : (
        products.map((p) => (
          <div key={p.id} style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            padding: "16px", background: "white",
            border: "1px solid #e5e7eb", borderRadius: "10px", marginBottom: "10px",
            opacity: p.is_active ? 1 : 0.6,
          }}>
            <div>
              <p style={{ fontWeight: "500", margin: 0 }}>{p.name}</p>
              <p style={{ fontSize: "13px", color: "#9ca3af", margin: "3px 0 0" }}>
                {p.days_until_expiry}d left ·
                <span style={{ color: "#0F6E56", fontWeight: "500" }}> {p.discount_percent}% off</span>
                · ₹{p.discounted_price?.toFixed(0)} (was ₹{p.original_price})
                · Qty: {p.quantity_available}
              </p>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => handleToggle(p)}
                style={{
                  padding: "6px 12px", borderRadius: "6px", cursor: "pointer",
                  background: p.is_active ? "#EAF3DE" : "#f3f4f6",
                  color: p.is_active ? "#27500A" : "#6b7280",
                  border: "1px solid #e5e7eb", fontSize: "13px",
                }}
              >
                {p.is_active ? "Active" : "Paused"}
              </button>
              <button
                onClick={() => handleDelete(p.id)}
                style={{
                  padding: "6px 12px", borderRadius: "6px", cursor: "pointer",
                  background: "#FCEBEB", color: "#791F1F",
                  border: "1px solid #fecaca", fontSize: "13px",
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}