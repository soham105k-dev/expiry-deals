import React from "react";
import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { useAuth } from "./hooks/useAuth";
import { useCart } from "./hooks/useCart";
import { signOut } from "./services/supabase";
import Login from "./pages/Login";
import Marketplace from "./pages/buyer/Marketplace";
import Cart from "./pages/buyer/Cart";
import SellerDashboard from "./pages/seller/SellerDashboard";
import ListProduct from "./pages/seller/ListProduct";
import ManageInventory from "./pages/seller/ManageInventory";
import SellerOrders from "./pages/seller/SellerOrders";

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ padding: "48px", textAlign: "center" }}>Loading...</div>;
  return user ? children : <Navigate to="/login" />;
}

const buyerLinks = [
  { to: "/", label: "Browse deals" },
  { to: "/cart", label: "Cart" },
];

const sellerLinks = [
  { to: "/seller", label: "Dashboard" },
  { to: "/seller/list", label: "+ New listing" },
  { to: "/seller/inventory", label: "My listings" },
  { to: "/seller/orders", label: "Orders" },
];

function Layout({ children, cartCount }) {
  const [mode, setMode] = React.useState("buyer");

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <nav style={{
        width: "220px", borderRight: "1px solid #e5e7eb",
        padding: "24px 16px", display: "flex",
        flexDirection: "column", gap: "4px",
        background: "white",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "20px" }}>
          <div style={{
            width: "28px", height: "28px", borderRadius: "50%",
            background: "#1D9E75", display: "flex",
            alignItems: "center", justifyContent: "center", fontSize: "14px",
          }}>
            🏷️
          </div>
          <span style={{ fontWeight: "600", fontSize: "15px" }}>Expiry Deals</span>
        </div>

        <div style={{
          display: "flex", background: "#f3f4f6",
          borderRadius: "8px", padding: "3px", marginBottom: "12px",
        }}>
          {["buyer", "seller"].map((m) => (
            <button key={m} onClick={() => setMode(m)} style={{
              flex: 1, padding: "5px", border: "none", cursor: "pointer",
              borderRadius: "6px", fontSize: "12px", fontWeight: "500",
              background: mode === m ? "white" : "transparent",
              color: mode === m ? "#111827" : "#9ca3af",
            }}>
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>

        {(mode === "buyer" ? buyerLinks : sellerLinks).map((link) => (
          <Link key={link.to} to={link.to} style={{
            padding: "8px 12px", borderRadius: "8px",
            textDecoration: "none", color: "#374151",
            fontSize: "14px", display: "flex",
            justifyContent: "space-between", alignItems: "center",
          }}>
            {link.label}
            {link.to === "/cart" && cartCount > 0 && (
              <span style={{
                background: "#1D9E75", color: "white",
                borderRadius: "50%", width: "18px", height: "18px",
                fontSize: "11px", display: "flex",
                alignItems: "center", justifyContent: "center",
              }}>
                {cartCount}
              </span>
            )}
          </Link>
        ))}

        <button
          onClick={signOut}
          style={{
            marginTop: "auto", padding: "8px 12px",
            border: "1px solid #e5e7eb", borderRadius: "8px",
            cursor: "pointer", background: "none",
            color: "#9ca3af", fontSize: "14px",
          }}
        >
          Sign out
        </button>
      </nav>

      <main style={{ flex: 1, background: "#f9fafb", minHeight: "100vh" }}>
        {children}
      </main>
    </div>
  );
}

export default function App() {
  const { cart, addToCart, removeFromCart, clearCart, cartTotal, cartCount } = useCart();

  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={
          <PrivateRoute>
            <Layout cartCount={cartCount}>
              <Marketplace onAddToCart={addToCart} />
            </Layout>
          </PrivateRoute>
        } />
        <Route path="/cart" element={
          <PrivateRoute>
            <Layout cartCount={cartCount}>
              <Cart cart={cart} onRemove={removeFromCart} onClear={clearCart} cartTotal={cartTotal} />
            </Layout>
          </PrivateRoute>
        } />
        <Route path="/seller" element={
          <PrivateRoute><Layout cartCount={cartCount}><SellerDashboard /></Layout></PrivateRoute>
        } />
        <Route path="/seller/list" element={
          <PrivateRoute><Layout cartCount={cartCount}><ListProduct /></Layout></PrivateRoute>
        } />
        <Route path="/seller/inventory" element={
          <PrivateRoute><Layout cartCount={cartCount}><ManageInventory /></Layout></PrivateRoute>
        } />
        <Route path="/seller/orders" element={
          <PrivateRoute><Layout cartCount={cartCount}><SellerOrders /></Layout></PrivateRoute>
        } />
      </Routes>
    </BrowserRouter>
  );
}