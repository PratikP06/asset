"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";

export default function SignupPage() {
  const router = useRouter();
  const [departments, setDepartments] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadDepartments() {
      const response = await fetch("/api/department");
      const data = await response.json();

      if (response.ok) {
        setDepartments(data.departments);
      } else {
        setError("Unable to load departments.");
      }
    }

    loadDepartments();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    const response = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        password,
        departmentId,
        termsAccepted,
      }),
    });

    const data = await response.json();
    setLoading(false);

    if (!response.ok) {
      setError(data.error);
      return;
    }

    router.push("/login");
  }

  return (
    <main className="auth-page-wrapper">
      <div className="auth-card">
        <LogoutButton />
        <h1 className="auth-title">Create Account</h1>
        <p className="auth-subtitle">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-input-group">
            <label className="auth-label" htmlFor="full-name">
              Full name
            </label>
            <input
              id="full-name"
              type="text"
              required
              className="auth-input"
              placeholder="John Doe"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className="auth-input-group">
            <label className="auth-label" htmlFor="email-address">
              Email address
            </label>
            <input
              id="email-address"
              type="email"
              required
              className="auth-input"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>

          <div className="auth-input-group">
            <label className="auth-label" htmlFor="department">
              Department
            </label>
            <select
              id="department"
              required
              className="auth-input"
              value={departmentId}
              onChange={(event) => setDepartmentId(event.target.value)}
            >
              <option value="">Select your department</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </div>

          <div className="auth-input-group">
            <label className="auth-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              minLength="8"
              className="auth-input"
              placeholder="••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          <div className="auth-checkbox-group">
            <input
              id="terms"
              type="checkbox"
              required
              checked={termsAccepted}
              onChange={(event) => setTermsAccepted(event.target.checked)}
            />
            <label htmlFor="terms" className="auth-checkbox-label">
              I agree to the <Link href="#">Terms of Service</Link> and{" "}
              <Link href="#">Privacy Policy</Link>
            </label>
          </div>

          {error && <p style={{ color: "crimson" }}>{error}</p>}

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? "Creating account…" : "Sign up"}
          </button>
        </form>
      </div>
    </main>
  );
}