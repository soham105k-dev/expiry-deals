import React, { useState, useEffect } from "react";
import { getSellerProducts, getSellerOrders } from "../../services/api";
import { Link } from "react-router-dom";

export default function SellerDashboard() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    getSellerProducts().then((r) => setProducts(r.data.products || []));
    getSellerOrders().then((r) => setOrders(r.data.orders || []));
  }, []);

  const totalSaved = orders.reduce(
    (sum, o) => sum + (o.original_price - o.discounted_price) * o.quantity,
    0
  );

  const kpis = [
    { label: "Active listings", value: products.filter((p) => p.is_active).length },
    { label: "Total orders", value: orders.length },
    { label: "Food waste saved", value: `₹${totalSaved.toFixed(0)}` },
  ];

  return (
    <div style={{ padding: "32px", maxWidth: "1100px", margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <h1 style={{ margin: 0 }}>Seller dashboard</h1>
          <p style={{ color: "#9ca3af", margin: "4px 0 0" }}>
            Manage your expiry listings and orders
          </p>
        </div>
        <Link to="/seller/list" style={{
          padding: "10px 20px", background: "#1D9E75", color: "white",
          borderRadius: "8px", textDecoration: "none",
          fontWeight: "500", fontSize: "14px",
        }}>
          + List new product
        </Link>
      </div>

      <div style={{
        display: "grid", gridTemplateColumns: "repeat(3, 1fr)",
        gap: "16px", marginBottom: "32px",
      }}>
        {kpis.map((kpi) => (
          <div key={kpi.label} style={{
            background: "#f9fafb", padding: "20px",
            borderRadius: "12px", border: "1px solid #e5e7eb",
          }}>
            <p style={{ fontSize: "13px", color: "#9ca3af", margin: "0 0 8px" }}>{kpi.label}</p>
            <p style={{ fontSize: "26px", fontWeight: "600", margin: 0 }}>{kpi.value}</p>
          </div>
        ))}
      </div>

      <h2 style={{ marginBottom: "12px" }}>Recent orders</h2>
      {orders.slice(0, 5).map((order) => (
        <div key={order.id} style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "14px 16px", background: "white",
          border: "1px solid #e5e7eb", borderRadius: "8px", marginBottom: "8px",
        }}>
          <div>
            <p style={{ fontWeight: "500", margin: 0 }}>{order.products?.name}</p>
            <p style={{ fontSize: "13px", color: "#9ca3af", margin: "2px 0 0" }}>
              Qty: {order.quantity} · Buyer: {order.profiles?.full_name || "Anonymous"}
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <p style={{ fontWeight: "600", color: "#0F6E56", margin: 0 }}>₹{order.total_amount}</p>
            <span style={{
              fontSize: "11px", padding: "2px 8px", borderRadius: "10px",
              background: order.status === "confirmed" ? "#EAF3DE" : "#FAEEDA",
              color: order.status === "confirmed" ? "#27500A" : "#633806",
            }}>
              {order.status}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}