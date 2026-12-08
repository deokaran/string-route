"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { downloadJsonFile } from "@/lib/fileExport";

interface MockRoute {
  id: string;
  name: string;
  path: string;
  method: string;
  statusCode: number;
  responseJson: unknown;
  createdAt: string;
  updatedAt: string;
}

const emptySubscribe = () => () => { };

function useOrigin() {
  return useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => "http://localhost:3000"
  );
}

const METHODS = ["GET", "POST"];

export default function TestPage() {
  const origin = useOrigin();

  const [routes, setRoutes] = useState<MockRoute[]>([]);
  const [loadingRoutes, setLoadingRoutes] = useState(true);

  // Form state
  const [selectedRouteId, setSelectedRouteId] = useState<string>("");
  const [method, setMethod] = useState<string>("GET");
  const [path, setPath] = useState<string>("");
  const [requestBody, setRequestBody] = useState<string>("");
  const [headers, setHeaders] = useState<string>("Content-Type: application/json");

  // Execution state
  const [sending, setSending] = useState(false);
  const [testResult, setTestResult] = useState<{
    status: number;
    statusText: string;
    latency: number;
    size: number;
    data: unknown;
    headers: Record<string, string>;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadRoutes() {
      try {
        const res = await fetch("/api/routes");
        const data = await res.json();
        if (data.routes && Array.isArray(data.routes)) {
          setRoutes(data.routes);

          const pendingRouteId = sessionStorage.getItem("stringroute_test_route_id");
          if (pendingRouteId) {
            sessionStorage.removeItem("stringroute_test_route_id");
            const found = data.routes.find((r: MockRoute) => r.id === pendingRouteId);
            if (found) {
              populateFromRoute(found);
            }
          }
        }
      } catch (err) {
        console.error("Failed to load routes", err);
      } finally {
        setLoadingRoutes(false);
      }
    }

    loadRoutes();
  }, []);

  function populateFromRoute(route: MockRoute) {
    const upper = route.method.toUpperCase();
    setSelectedRouteId(route.id);
    setMethod(upper === "POST" ? "POST" : "GET");
    setPath(route.path.startsWith("/") ? route.path : `/${route.path}`);

    // If method is POST and there's sample json
    if (upper === "POST" && route.responseJson) {
      setRequestBody(
        typeof route.responseJson === "object"
          ? JSON.stringify(route.responseJson, null, 2)
          : String(route.responseJson)
      );
    }
  }

  function handleSelectSavedRoute(id: string) {
    setSelectedRouteId(id);
    if (!id) return;
    const found = routes.find((r) => r.id === id);
    if (found) {
      populateFromRoute(found);
    }
  }

  async function handleSendRequest(e: React.FormEvent) {
    e.preventDefault();

    if (!path.trim()) {
      alert("Please enter a route path.");
      return;
    }

    const cleanPath = path.trim().startsWith("/") ? path.trim() : `/${path.trim()}`;
    const targetUrl = `${origin}/r${cleanPath}`;

    setSending(true);
    setTestResult(null);
    const startTime = performance.now();

    try {
      const options: RequestInit = {
        method,
      };

      // Parse headers
      const parsedHeaders: Record<string, string> = {};
      if (headers.trim()) {
        const lines = headers.split("\n");
        for (const line of lines) {
          const colonIdx = line.indexOf(":");
          if (colonIdx > 0) {
            const key = line.substring(0, colonIdx).trim();
            const val = line.substring(colonIdx + 1).trim();
            if (key) parsedHeaders[key] = val;
          }
        }
      }
      options.headers = parsedHeaders;

      // Add body for POST method
      if (method === "POST" && requestBody.trim()) {
        options.body = requestBody;
      }

      const res = await fetch(targetUrl, options);
      const elapsed = Math.round(performance.now() - startTime);

      const resHeaders: Record<string, string> = {};
      res.headers.forEach((val, key) => {
        resHeaders[key] = val;
      });

      const contentType = res.headers.get("content-type") || "";
      let resData: unknown;
      let rawText = "";

      if (contentType.includes("application/json")) {
        resData = await res.json();
        rawText = JSON.stringify(resData);
      } else {
        rawText = await res.text();
        try {
          resData = JSON.parse(rawText);
        } catch {
          resData = rawText;
        }
      }

      setTestResult({
        status: res.status,
        statusText: res.statusText || (res.status === 200 ? "OK" : "Response"),
        latency: elapsed,
        size: new Blob([rawText]).size,
        data: resData,
        headers: resHeaders,
      });
    } catch (err: unknown) {
      const elapsed = Math.round(performance.now() - startTime);
      setTestResult({
        status: 500,
        statusText: "Connection Error",
        latency: elapsed,
        size: 0,
        data: {
          error: "Failed to connect to endpoint",
          details: err instanceof Error ? err.message : String(err),
        },
        headers: {},
      });
    } finally {
      setSending(false);
    }
  }

  function copyResponse() {
    if (!testResult) return;
    const content =
      typeof testResult.data === "string"
        ? testResult.data
        : JSON.stringify(testResult.data, null, 2);
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main className="mx-auto p-6 sm:p-8 font-sans">
      {/* Page Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0B192C]">
            Test Route
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Send HTTP requests to test your mock endpoints and inspect responses.
          </p>
        </div>

        <Link
          href="/dashboard"
          className="rounded-lg border border-blue-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-blue-50"
        >
          View All Routes
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Request Form (Left/Top) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-lg border border-blue-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-[#0B192C] border-b border-blue-100 pb-3">
              Request Configuration
            </h2>

            {/* Quick Pick Saved Route */}
            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700">
                Select from Saved Routes
              </label>
              <select
                value={selectedRouteId}
                onChange={(e) => handleSelectSavedRoute(e.target.value)}
                disabled={loadingRoutes}
                className="mt-1 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-700"
              >
                <option value="">Choose route</option>
                {routes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.method} {r.path} {r.name ? `(${r.name})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <form onSubmit={handleSendRequest} className="mt-4 space-y-4">
              {/* Method Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  HTTP Method
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {METHODS.map((m) => {
                    const isSelected = method === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMethod(m)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer border ${isSelected
                          ? "bg-[#0B192C] text-white border-[#0B192C]"
                          : "border-blue-200 bg-white text-slate-700 hover:bg-blue-50"
                          }`}
                      >
                        {m === "GET" ? "GET (Fetch)" : m}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Endpoint URL / Path */}
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Endpoint Path
                </label>
                <div className="mt-1 flex rounded-lg border border-blue-200 bg-white overflow-hidden focus-within:border-blue-700">
                  <span className="flex items-center bg-blue-50/70 px-3 text-xs font-mono text-blue-900 border-r border-blue-200 select-none">
                    {origin}/r
                  </span>
                  <input
                    type="text"
                    value={path}
                    onChange={(e) => setPath(e.target.value)}
                    placeholder="/users"
                    required
                    className="w-full px-3 py-2 text-xs font-mono text-slate-800 outline-none"
                  />
                </div>
              </div>

              {/* Headers */}
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Headers (one per line)
                </label>
                <textarea
                  value={headers}
                  onChange={(e) => setHeaders(e.target.value)}
                  rows={2}
                  className="mt-1 w-full rounded-lg border border-blue-200 bg-white p-3 font-mono text-xs text-slate-800 outline-none focus:border-blue-700"
                  placeholder="Content-Type: application/json"
                />
              </div>

              {/* Request Body (for POST) */}
              {method === "POST" && (
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      Request Body (JSON)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          if (requestBody.trim()) {
                            setRequestBody(JSON.stringify(JSON.parse(requestBody), null, 2));
                          }
                        } catch {
                          alert("Invalid JSON format.");
                        }
                      }}
                      className="text-[11px] text-blue-700 hover:text-blue-900 cursor-pointer"
                    >
                      Format JSON
                    </button>
                  </div>
                  <textarea
                    value={requestBody}
                    onChange={(e) => setRequestBody(e.target.value)}
                    rows={5}
                    placeholder='{"key": "value"}'
                    className="mt-1 w-full rounded-lg border border-blue-200 bg-white p-3 font-mono text-xs text-slate-800 outline-none focus:border-blue-700"
                  />
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={sending}
                  className="rounded-lg bg-[#0B192C] border border-[#0B192C] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-900 disabled:opacity-60 cursor-pointer"
                >
                  {sending ? "Sending..." : "Send Request"}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Response Viewer (Right/Bottom) */}
        <div className="lg:col-span-5">
          <div className="rounded-lg border border-blue-200 bg-white p-5 min-h-[380px] flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-100 pb-3">
              <h2 className="text-sm font-semibold text-[#0B192C]">
                Response
              </h2>

              {testResult && (
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-500">
                    {testResult.latency} ms
                  </span>
                  <button
                    onClick={copyResponse}
                    className="rounded-lg border border-blue-200 bg-white px-2 py-0.5 text-xs text-slate-700 hover:bg-blue-50 cursor-pointer"
                  >
                    {copied ? "Copied" : "Copy"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadJsonFile(
                        testResult.data,
                        `${path || "response"}-response`
                      )
                    }
                    className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-900 hover:bg-blue-100 cursor-pointer"
                  >
                    Export as JSON
                  </button>
                </div>
              )}
            </div>

            {testResult ? (
              <div className="mt-4 flex-1 flex flex-col space-y-4">
                {/* Status and Metrics bar */}
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold font-mono border ${testResult.status >= 200 && testResult.status < 300
                      ? "bg-blue-50 text-blue-900 border-blue-200"
                      : "bg-red-50 text-red-700 border-red-300"
                      }`}
                  >
                    {testResult.status} {testResult.statusText}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    {testResult.size > 0 ? `${testResult.size} B` : ""}
                  </span>
                </div>

                {/* Response Body Box */}
                <div className="flex-1">
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Response
                  </label>
                  <pre className="h-64 overflow-auto rounded-lg border border-blue-200 bg-blue-50/30 p-3 font-mono text-xs text-slate-900 leading-relaxed select-all">
                    {typeof testResult.data === "string"
                      ? testResult.data
                      : JSON.stringify(testResult.data, null, 2)}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-400 text-xs">
                <p>No request sent yet.</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Select a saved route or enter a path and click &quot;Send Request&quot;.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
