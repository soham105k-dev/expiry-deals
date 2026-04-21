import React from "react";
import { createOrder } from "../../services/api";
import toast from "react-hot-toast";

export default function Cart({ cart, onRemove, onClear, cartTotal }) {
  if (cart.length === 0) {
    return (
      <div style={{ padding: "48px", textAlign: "center" }}>
        <p style={{ fontSize: "32px" }}>🛒</p>
        <p style={{ color: "#9ca3af" }}>Your cart is empty. Go grab some deals!</p>
      </div>
    );
  }

  const handleCheckout = async () => {
    try {
      for (const item of cart) {
        await createOrder({ product_id: item.id, quantity: item.cartQty });
      }
      onClear();
      toast.success("Order placed! Collect your items from the seller.");
    } catch (err) {
      toast.error(err.response?.data?.error || "Checkout failed");
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "700px", margin: "0 auto" }}>
      <h1 style={{ marginBottom: "24px" }}>Your cart</h1>

      {cart.map((item) => (
        <div key={item.id} style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "16px", border: "1px solid #e5e7eb",
          borderRadius: "10px", marginBottom: "10px", background: "white",
        }}>
          <div>
            <p style={{ fontWeight: "500", margin: "0 0 2px" }}>{item.name}</p>
            <p style={{ fontSize: "13px", color: "#9ca3af", margin: 0 }}>
              Qty: {item.cartQty} × ₹{item.discounted_price?.toFixed(0)}
              <span style={{
                marginLeft: "8px", fontSize: "11px",
                background: "#FCEBEB", color: "#791F1F",
                padding: "2px 6px", borderRadius: "10px",
              }}>
                {item.discount_percent}% off
              </span>
            </p>
          </div>
          <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
            <span style={{ fontWeight: "600", color: "#0F6E56" }}>
              ₹{(item.discounted_price * item.cartQty).toFixed(0)}
            </span>
            <button
              onClick={() => onRemove(item.id)}
              style={{
                background: "none", border: "none",
                cursor: "pointer", color: "#ef4444", fontSize: "18px",
              }}
            >
              ×
            </button>
          </div>
        </div>
      ))}

      <div style={{
        display: "flex", justifyContent: "space-between",
        padding: "16px 0", borderTop: "2px solid #e5e7eb", marginTop: "8px",
      }}>
        <span style={{ fontWeight: "500" }}>Total saved</span>
        <span style={{ color: "#0F6E56", fontWeight: "600" }}>
          ₹{cart.reduce((sum, i) => sum + (i.original_price - i.discounted_price) * i.cartQty, 0).toFixed(0)}
        </span>
      </div>
      <div style={{
        display: "flex", justifyContent: "space-between",
        padding: "8px 0 16px", borderBottom: "1px solid #e5e7eb",
      }}>
        <span style={{ fontWeight: "600", fontSize: "18px" }}>Total</span>
        <span style={{ fontWeight: "700", fontSize: "20px" }}>₹{cartTotal.toFixed(0)}</span>
      </div>

      <button
        onClick={handleCheckout}
        style={{
          width: "100%", padding: "14px",
          background: "#1D9E75", color: "white",
          border: "none", borderRadius: "10px",
          cursor: "pointer", fontSize: "16px",
          fontWeight: "600", marginTop: "16px",
        }}
      >
        Place order — pay at pickup
      </button>
    </div>
  );
}