import React from "react";
import { tierColors } from "../utils/discountEngine";

export default function ProductCard({ product, onAddToCart }) {
  const colors = tierColors[product.tier] || tierColors.safe;

  return (
    <div style={{
      background: "white",
      border: "1px solid #e5e7eb",
      borderRadius: "12px",
      overflow: "hidden",
      cursor: "pointer",
      transition: "border-color 0.15s",
    }}>
      <div style={{
        background: colors.bg,
        height: "140px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
      }}>
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <span style={{ fontSize: "48px" }}>🛒</span>
        )}
        <span style={{
          position: "absolute", top: "8px", left: "8px",
          background: colors.badge, color: colors.badgeText,
          fontSize: "11px", fontWeight: "600",
          padding: "3px 8px", borderRadius: "20px",
        }}>
          {product.discount_percent}% off
        </span>
        <span style={{
          position: "absolute", top: "8px", right: "8px",
          background: colors.bg, color: colors.text,
          fontSize: "10px", fontWeight: "500",
          padding: "3px 7px", borderRadius: "20px",
          border: `1px solid ${colors.text}30`,
        }}>
          {product.days_until_expiry}d left
        </span>
      </div>

      <div style={{ padding: "12px" }}>
        <p style={{ fontSize: "10px", color: "#9ca3af", margin: "0 0 3px" }}>
          {product.profiles?.full_name || "Seller"}
        </p>
        <p style={{ fontSize: "14px", fontWeight: "500", margin: "0 0 4px", color: "#111827" }}>
          {product.name}
        </p>

        <div style={{
          height: "3px", background: "#f3f4f6",
          borderRadius: "2px", marginBottom: "8px", overflow: "hidden",
        }}>
          <div style={{
            height: "100%",
            width: `${Math.min((product.discount_percent / 60) * 100, 100)}%`,
            background: colors.badge,
            borderRadius: "2px",
          }} />
        </div>

        <div style={{ display: "flex", alignItems: "baseline", gap: "6px", marginBottom: "10px" }}>
          <span style={{ fontSize: "16px", fontWeight: "600", color: "#0F6E56" }}>
            ₹{product.discounted_price?.toFixed(0)}
          </span>
          <span style={{ fontSize: "12px", color: "#9ca3af", textDecoration: "line-through" }}>
            ₹{product.original_price?.toFixed(0)}
          </span>
        </div>

        <button
          onClick={() => onAddToCart(product)}
          style={{
            width: "100%", padding: "7px",
            background: "white", color: "#0F6E56",
            border: "1px solid #1D9E75",
            borderRadius: "8px", cursor: "pointer",
            fontSize: "13px", fontWeight: "500",
          }}
        >
          Add to cart
        </button>
      </div>
    </div>
  );
}