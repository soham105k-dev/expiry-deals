import React, { useState, useEffect } from "react";
import { getSellerOrders, updateOrderStatus } from "../../services/api";
import toast from "react-hot-toast";

const STATUS_FLOW = ["pending", "confirmed", "picked_up"];

export default function SellerOrders() {
  const [orders, setOrders] = useState([]);

  const load = () =>
    getSellerOrders().then((r) => setOrders(r.data.orders || []));

  useEffect(() => { load(); }, []);

  const handleStatus = async (orderId, newStatus) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      toast.success(`Order marked as ${newStatus}`);
      load();
    } catch {
      toast.error("Status update failed");
    }
  };

  return (
    <div style={{ padding: "32px", maxWidth: "900px", margin: "0 auto" }}>
      <h1 style={{ marginBottom: "24px" }}>Incoming orders</h1>

      {orders.length === 0 ? (
        <p style={{ color: "#9ca3af" }}>No orders yet.</p>
      ) : (
        orders.map((order) => {
          const nextStatus = STATUS_FLOW[STATUS_FLOW.indexOf(order.status) + 1];
          return (
            <div key={order.id} style={{
              padding: "16px", background: "white",
              border: "1px solid #e5e7eb", borderRadius: "10px", marginBottom: "10px",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>
                  <p style={{ fontWeight: "500", margin: 0 }}>{order.products?.name}</p>
                  <p style={{ fontSize: "13px", color: "#9ca3af", margin: "3px 0 0" }}>
                    Buyer: {order.profiles?.full_name || "N/A"} · {order.profiles?.phone || "No phone"}
                  </p>
                  <p style={{ fontSize: "13px", color: "#9ca3af", margin: "2px 0 0" }}>
                    Qty: {order.quantity} · Total: <strong style={{ color: "#0F6E56" }}>₹{order.total_amount}</strong>
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span style={{
                    padding: "3px 10px", borderRadius: "12px", fontSize: "12px",
                    background: order.status === "picked_up" ? "#EAF3DE" : "#FAEEDA",
                    color: order.status === "picked_up" ? "#27500A" : "#633806",
                  }}>
                    {order.status}
                  </span>
                  {nextStatus && (
                    <button
                      onClick={() => handleStatus(order.id, nextStatus)}
                      style={{
                        display: "block", marginTop: "8px",
                        padding: "6px 12px", background: "#1D9E75", color: "white",
                        border: "none", borderRadius: "6px", cursor: "pointer",
                        fontSize: "12px",
                      }}
                    >
                      Mark as {nextStatus}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}