"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function Register() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!name.trim() || !email.trim() || !password.trim()) {
      setError("Please fill in all fields.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to create account.");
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
            <span className="inline-block h-2.5 w-2.5 rounded-lg bg-blue-600" />
            <span>StringRoute</span>
          </div>
          <h1 className="mt-4 text-xl font-semibold text-[#0B192C]">
            Create Account
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Register to create and serve your own JSON APIs
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex Chen"
              required
              className="mt-1 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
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
              placeholder="Create a password"
              required
              className="mt-1 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-700"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#0B192C] border border-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-60 cursor-pointer"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <hr className="my-6 border-blue-100" />

        <div className="text-center text-sm text-slate-500">
          <span>Already have an account? </span>
          <Link
            href="/login"
            className="font-semibold text-blue-800 hover:underline"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
