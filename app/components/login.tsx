"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to sign in.");
        setLoading(false);
        return;
      }

      if (typeof window !== "undefined" && data.user) {
        localStorage.setItem("stringroute_user", JSON.stringify(data.user));
      }

      router.push("/dashboard");
    } catch {
      setError("A network error occurred. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-blue-50/40 p-4 font-sans text-slate-800">
      <div className="w-full max-w-md rounded-lg border border-blue-200 bg-white p-8">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 text-2xl font-bold tracking-tight text-[#0B192C]">
            <span>StringRoute</span>
          </div>
          <h1 className="mt-4 text-xl font-semibold text-[#0B192C]">
            Sign In
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in to manage and test your custom routes
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              className="mt-1 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              className="mt-1 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-700"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#0B192C] border border-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-60 cursor-pointer"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <hr className="my-6 border-blue-100" />

        <div className="text-center text-sm text-slate-500">
          <span>Do not have an account? </span>
          <Link
            href="/register"
            className="font-semibold text-blue-800 hover:underline"
          >
            Register
          </Link>
        </div>
      </div>
    </div>
  );
}
