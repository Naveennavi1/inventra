import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Boxes,
  User,
  Lock,
  Eye,
  EyeOff,
  LogIn,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();

  const { login } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!username.trim() || !password) {
      setError("Please enter your username and password.");
      return;
    }

    try {
      setLoading(true);

      await login(username.trim(), password);

      navigate("/dashboard", {
        replace: true,
      });

    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : err.message || "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">

      <div className="login-card">

        {/* BRAND */}
        <div className="login-brand">

          <div className="login-logo">
            <Boxes size={30} />
          </div>

          <h1>Inventra</h1>

          <p>Smart Retail Management System</p>

        </div>

        {/* HEADING */}
        <div className="login-heading">

          <h2>Welcome Back!</h2>

          <p>
            Sign in to access your Inventra dashboard.
          </p>

        </div>

        {/* LOGIN FORM */}
        <form onSubmit={handleSubmit}>

          <label>Username</label>

          <div className="login-input">

            <User size={18} />

            <input
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />

          </div>

          <label>Password</label>

          <div className="login-input">

            <Lock size={18} />

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() =>
                setShowPassword(!showPassword)
              }
              aria-label={
                showPassword ? "Hide password" : "Show password"
              }
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>

          </div>

          {/* ERROR */}
          {error && (
            <div className="login-error">
              {error}
            </div>
          )}

          {/* LOGIN BUTTON */}
          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >

            {loading ? (
              "Signing in..."
            ) : (
              <>
                <LogIn size={17} />
                Sign In
              </>
            )}

          </button>

        </form>

        <div className="login-footer">
          Inventra Management System · v2.0
        </div>

      </div>

    </div>
  );
}