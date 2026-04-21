import React, { useState } from "react";
import { signInWithEmail, signUpWithEmail } from "../services/supabase";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);

  // ✅ Email validation function
  const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = async () => {
    const cleanEmail = email.trim().toLowerCase();

    // ✅ Basic validation
    if (!cleanEmail || !password) {
      return toast.error("Please fill in all fields");
    }

    if (!isValidEmail(cleanEmail)) {
      return toast.error("Enter a valid email address");
    }

    setLoading(true);

    try {
      if (isSignUp) {
        // ✅ SIGN UP
        const { data, error } = await signUpWithEmail(cleanEmail, password);

        if (error) throw error;

        toast.success("Account created! Check your email to verify.");
      } else {
        // ✅ SIGN IN
        const { data, error } = await signInWithEmail(cleanEmail, password);

        if (error) throw error;

        // ✅ Ensure session exists
        if (!data?.session) {
          throw new Error("Login failed. No session found.");
        }

        toast.success("Login successful!");
        navigate("/");
      }
    } catch (err) {
      console.error("Auth Error:", err);

      // ✅ Handle rate limit error gracefully
      if (
        err.message?.toLowerCase().includes("rate limit") ||
        err.message?.toLowerCase().includes("too many requests")
      ) {
        toast.error(
          "Too many login attempts. Please wait 15 minutes before trying again."
        );
      } else {
        toast.error(err.message || "Authentication failed");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f9fafb",
      }}
    >
      <div
        style={{
          background: "white",
          border: "1px solid #e5e7eb",
          borderRadius: "16px",
          padding: "40px",
          width: "360px",
          textAlign: "center",
        }}
      >
        {/* Logo */}
        <div
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            background: "#1D9E75",
            margin: "0 auto 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "22px",
          }}
        >
          🏷️
        </div>

        <h1 style={{ fontSize: "22px", fontWeight: "600", margin: "0 0 4px" }}>
          Expiry Deals
        </h1>

        <p
          style={{
            color: "#9ca3af",
            fontSize: "14px",
            marginBottom: "28px",
          }}
        >
          Save money. Reduce food waste.
        </p>

        {/* Email Input */}
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email address"
          style={{
            width: "100%",
            padding: "10px 12px",
            marginBottom: "10px",
            border: "1px solid #d1d5db",
            borderRadius: "8px",
            fontSize: "14px",
            boxSizing: "border-box",
          }}
        />

        {/* Password Input */}
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          style={{
            width: "100%",
            padding: "10px 12px",
            marginBottom: "16px",
            border: "1px solid #d1d5db",
            borderRadius: "8px",
            fontSize: "14px",
            boxSizing: "border-box",
          }}
        />

        {/* Submit Button */}
        <button
          onClick={handleSubmit}
          disabled={loading}
          style={{
            width: "100%",
            padding: "12px",
            background: loading ? "#9ca3af" : "#1D9E75",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: loading ? "not-allowed" : "pointer",
            fontSize: "15px",
            fontWeight: "500",
          }}
        >
          {loading
            ? "Please wait..."
            : isSignUp
            ? "Create account"
            : "Sign in"}
        </button>

        {/* Toggle */}
        <p
          onClick={() => setIsSignUp(!isSignUp)}
          style={{
            marginTop: "16px",
            fontSize: "13px",
            color: "#1D9E75",
            cursor: "pointer",
          }}
        >
          {isSignUp
            ? "Already have an account? Sign in"
            : "New here? Create an account"}
        </p>
      </div>
    </div>
  );
}