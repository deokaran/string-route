"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

const emptySubscribe = () => () => { };

interface StoredUser {
  name?: string;
  email?: string;
}

const EMPTY_USER: StoredUser = { name: "", email: "" };

function useStoredUser(): StoredUser {
  const raw = useSyncExternalStore(
    emptySubscribe,
    () => {
      try {
        return localStorage.getItem("stringroute_user") || "";
      } catch {
        return "";
      }
    },
    () => ""
  );

  return useMemo(() => {
    if (!raw) return EMPTY_USER;
    try {
      return JSON.parse(raw) as StoredUser;
    } catch {
      return EMPTY_USER;
    }
  }, [raw]);
}

export default function ProfilePage() {
  const user = useStoredUser();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      setError("Please fill in all password fields.");
      return;
    }

    if (newPassword.trim().length < 4) {
      setError("New password must be at least 4 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          currentPassword,
          newPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to update password.");
        setSubmitting(false);
        return;
      }

      setSuccess("Your password has been updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto p-6 sm:p-8 font-sans">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-[#0B192C]">
          Account Profile
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Manage your account information and update your password.
        </p>
      </div>

      {/* Account Info Card */}
      <div className="rounded-lg border border-blue-200 bg-white p-5 mb-6">
        <h2 className="text-sm font-semibold text-[#0B192C] border-b border-blue-100 pb-3">
          Account Details
        </h2>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <span className="block text-slate-500 font-medium">Full Name</span>
            <span className="mt-1 block text-sm font-semibold text-slate-800">
              {user.name || "User"}
            </span>
          </div>

          <div>
            <span className="block text-slate-500 font-medium">Email Address</span>
            <span className="mt-1 block text-sm font-semibold text-slate-800">
              {user.email || "No email associated"}
            </span>
          </div>
        </div>
      </div>

      {/* Change Password Card */}
      <div className="rounded-lg border border-blue-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-[#0B192C] border-b border-blue-100 pb-3">
          Change Password
        </h2>

        {error && (
          <div className="mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-600">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs font-medium text-blue-900">
            {success}
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter your current password"
              required
              className="mt-1 w-full max-w-xs rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-700"
            />
          </div>
          <div className="flex flex-wrap gap-5">

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter your new password"
                required
                className="mt-1 w-[320px] rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your new password"
                required
                className="mt-1 w-[320px] rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0B192C] border border-[#0B192C] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-900 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
