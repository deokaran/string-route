"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const emptySubscribe = () => () => { };

function useOrigin() {
  return useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => "http://localhost:3000"
  );
}

export default function CreateRoutePage() {
  const origin = useOrigin();
  const router = useRouter();

  const [pathInput, setPathInput] = useState("");
  const [method, setMethod] = useState("GET");
  const [statusCode, setStatusCode] = useState(200);
  const [name, setName] = useState("");
  const [jsonText, setJsonText] = useState(
    JSON.stringify(
      {
        message: "Hello from mock route",
        success: true,
      },
      null,
      2
    )
  );

  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleCreateRoute(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!pathInput.trim()) {
      setFormError("Route path is required.");
      return;
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(jsonText);
    } catch {
      setFormError("Invalid JSON. Please ensure your syntax is correct.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/routes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || undefined,
          path: pathInput.trim(),
          method,
          statusCode: Number(statusCode) || 200,
          responseJson: parsedJson,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setFormError(data.error || "Failed to create route.");
        setSubmitting(false);
        return;
      }

      setFormSuccess(`Route created successfully: /r${data.route.path}`);
      setPathInput("");
      setName("");
      // Redirect to routes list after short pause or let them click
      setTimeout(() => {
        router.push("/dashboard");
      }, 700);
    } catch {
      setFormError("A network error occurred. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto p-6 sm:p-8 font-sans">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0B192C]">
            Create New Route
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Define an endpoint and input the JSON payload to serve on HTTP requests.
          </p>
        </div>

        <Link
          href="/dashboard"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          View Routes List
        </Link>
      </div>

      <div className="rounded-lg border border-slate-300 bg-white p-5">
        {formError && (
          <div className="mb-5 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-600">
            {formError}
          </div>
        )}

        {formSuccess && (
          <div className="mb-5 rounded-lg border border-slate-300 bg-slate-50 p-3 text-xs font-medium text-slate-800">
            {formSuccess}
          </div>
        )}

        <form onSubmit={handleCreateRoute} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            {/* Method */}
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                HTTP Method
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#0B192C]"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="DELETE">DELETE</option>
                <option value="PATCH">PATCH</option>
                <option value="ALL">ALL</option>
              </select>
            </div>

            {/* Path */}
            <div className="sm:col-span-6">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Route Path
              </label>
              <div className="flex items-center rounded-lg border border-slate-300 bg-white px-3 py-2 focus-within:border-[#0B192C]">
                <span className="font-mono text-xs text-slate-500 mr-1 select-none">/r</span>
                <input
                  type="text"
                  value={pathInput}
                  onChange={(e) => setPathInput(e.target.value)}
                  placeholder="/my-endpoint"
                  required
                  className="w-full bg-transparent font-mono text-xs text-slate-800 outline-none"
                />
              </div>
              {pathInput && (
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  Full endpoint: {origin}/r{pathInput.startsWith("/") ? "" : "/"}{pathInput}
                </p>
              )}
            </div>

            {/* Status Code */}
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status Code
              </label>
              <input
                type="number"
                value={statusCode}
                onChange={(e) => setStatusCode(Number(e.target.value))}
                placeholder="200"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-800 outline-none focus:border-[#0B192C]"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description (Optional)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Products API"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#0B192C]"
            />
          </div>

          {/* Response JSON */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Response JSON Payload
            </label>
            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              rows={8}
              required
              className="w-full rounded-lg border border-slate-300 bg-slate-100 p-3 font-mono text-xs text-slate-900 outline-none focus:border-[#0B192C] focus:bg-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0B192C] border border-[#0B192C] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Saving..." : "Create Route"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
