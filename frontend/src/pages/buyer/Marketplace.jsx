import React, { useState, useEffect } from "react";
import { getProducts } from "../../services/api";
import ProductCard from "../../components/ProductCard";
import toast from "react-hot-toast";

const CATEGORIES = ["all", "dairy", "bakery", "snacks", "beverages", "frozen", "produce"];

export default function Marketplace({ onAddToCart }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("discount");

  useEffect(() => {
    setLoading(true);
    getProducts({ category, sort })
      .then((res) => setProducts(res.data.products || []))
      .catch(() => toast.error("Failed to load products"))
      .finally(() => setLoading(false));
  }, [category, sort]);

  const hotDeals = products.filter((p) => p.tier === "hot");
  const warmDeals = products.filter((p) => p.tier === "warm");
  const safeDeals = products.filter((p) => p.tier === "safe");

  const handleAdd = (product) => {
    onAddToCart(product);
    toast.success(`${product.name} added to cart!`);
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1100px", margin: "0 auto" }}>
      <div style={{
        background: "#E1F5EE", borderRadius: "12px",
        padding: "16px 20px", marginBottom: "20px",
        display: "flex", justifyContent: "space-between", alignItems: "center",
      }}>
        <div>
          <p style={{ margin: 0, fontWeight: "500", color: "#085041" }}>
            Save money. Reduce waste.
          </p>
          <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#0F6E56" }}>
            Discounts auto-applied based on expiry date.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          {[
            { label: "1–2 days · 60% off", bg: "#FCEBEB", color: "#791F1F" },
            { label: "3–5 days · 35% off", bg: "#FAEEDA", color: "#633806" },
            { label: "6–10 days · 20% off", bg: "#EAF3DE", color: "#27500A" },
          ].map((badge) => (
            <span key={badge.label} style={{
              background: badge.bg, color: badge.color,
              fontSize: "11px", fontWeight: "500",
              padding: "4px 10px", borderRadius: "20px",
            }}>
              {badge.label}
            </span>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            style={{
              padding: "5px 14px", borderRadius: "20px", cursor: "pointer",
              background: category === cat ? "#1D9E75" : "white",
              color: category === cat ? "white" : "#6b7280",
              border: `1px solid ${category === cat ? "#1D9E75" : "#e5e7eb"}`,
              fontSize: "13px", fontWeight: "500",
              textTransform: "capitalize",
            }}
          >
            {cat === "all" ? "All deals" : cat}
          </button>
        ))}
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          style={{
            marginLeft: "auto", padding: "5px 10px",
            border: "1px solid #e5e7eb", borderRadius: "8px",
            fontSize: "13px", background: "white",
          }}
        >
          <option value="discount">Biggest discount</option>
          <option value="expiry">Expiring soonest</option>
          <option value="price_asc">Price: low to high</option>
        </select>
      </div>

      {loading ? (
        <p style={{ color: "#9ca3af", textAlign: "center", padding: "48px" }}>Loading deals...</p>
      ) : (
        <>
          {hotDeals.length > 0 && (
            <Section title="Flash deals — expiring in 1–2 days" products={hotDeals} onAdd={handleAdd} />
          )}
          {warmDeals.length > 0 && (
            <Section title="Good deals — 3 to 5 days remaining" products={warmDeals} onAdd={handleAdd} />
          )}
          {safeDeals.length > 0 && (
            <Section title="Stock up — 6 to 10 days remaining" products={safeDeals} onAdd={handleAdd} />
          )}
          {products.length === 0 && (
            <p style={{ textAlign: "center", color: "#9ca3af", padding: "48px" }}>
              No products listed yet in this category.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function Section({ title, products, onAdd }) {
  return (
    <div style={{ marginBottom: "32px" }}>
      <p style={{
        fontSize: "11px", fontWeight: "500", color: "#9ca3af",
        textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "12px",
      }}>
        {title}
      </p>
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))",
        gap: "12px",
      }}>
        {products.map((p) => (
          <ProductCard key={p.id} product={p} onAddToCart={onAdd} />
        ))}
      </div>
    </div>
  );
}