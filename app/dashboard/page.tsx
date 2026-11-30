"use client";

import { useEffect, useState, useSyncExternalStore, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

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

const METHODS = ["ALL", "GET", "POST", "PUT", "DELETE", "PATCH"];

function RoutesListContent() {
  const origin = useOrigin();
  const searchParams = useSearchParams();

  const [selectedMethod, setSelectedMethod] = useState<string>(() => {
    return (searchParams.get("method") || "ALL").toUpperCase();
  });

  const [routes, setRoutes] = useState<MockRoute[]>([]);
  const [loading, setLoading] = useState(true);

  // Copy feedback
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Test state
  const [activeTestingId, setActiveTestingId] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [testResponse, setTestResponse] = useState<{
    path: string;
    status: number;
    latency: number;
    data: unknown;
  } | null>(null);

  useEffect(() => {
    fetchRoutes();
  }, []);

  // Listen for method changes from the sidebar sub-menu
  useEffect(() => {
    function handleMethodChange(e: Event) {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        setSelectedMethod(customEvent.detail);
      }
    }
    window.addEventListener("stringroute-filter-method", handleMethodChange);
    return () => {
      window.removeEventListener("stringroute-filter-method", handleMethodChange);
    };
  }, []);

  function handleSelectMethod(method: string) {
    setSelectedMethod(method);
    // Broadcast active method to sidebar so its highlight stays in sync
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("stringroute-active-method", { detail: method })
      );
      if (window.location.search) {
        window.history.replaceState({}, "", window.location.pathname);
      }
    }
  }

  async function fetchRoutes() {
    try {
      setLoading(true);
      const res = await fetch("/api/routes");
      const data = await res.json();
      if (data.routes) {
        setRoutes(data.routes);
      }
    } catch (err) {
      console.error("Failed to fetch routes", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteRoute(id: string) {
    if (!confirm("Delete this route?")) return;
    try {
      await fetch(`/api/routes/${id}`, { method: "DELETE" });
      setRoutes((prev) => prev.filter((r) => r.id !== id));
      if (testResponse && activeTestingId === id) {
        setTestResponse(null);
      }
    } catch (err) {
      console.error("Failed to delete route", err);
    }
  }

  function copyUrl(route: MockRoute) {
    const full = `${origin}/r${route.path}`;
    navigator.clipboard.writeText(full);
    setCopiedId(route.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function handleTestRoute(route: MockRoute) {
    setIsTesting(true);
    setActiveTestingId(route.id);
    const startTime = performance.now();

    try {
      const targetUrl = `${origin}/r${route.path}`;
      const res = await fetch(targetUrl, {
        method: route.method === "ALL" ? "GET" : route.method,
      });
      const elapsed = Math.round(performance.now() - startTime);

      const contentType = res.headers.get("content-type") || "";
      let payload: unknown;
      if (contentType.includes("application/json")) {
        payload = await res.json();
      } else {
        const text = await res.text();
        try {
          payload = JSON.parse(text);
        } catch {
          payload = text;
        }
      }

      setTestResponse({
        path: route.path,
        status: res.status,
        latency: elapsed,
        data: payload,
      });
    } catch (err: unknown) {
      const elapsed = Math.round(performance.now() - startTime);
      setTestResponse({
        path: route.path,
        status: 500,
        latency: elapsed,
        data: {
          error: "Failed to connect to route",
          details: err instanceof Error ? err.message : String(err),
        },
      });
    } finally {
      setIsTesting(false);
    }
  }

  // Filter routes based on selected method sub-menu
  const filteredRoutes = routes.filter((r) => {
    if (selectedMethod === "ALL") return true;
    return r.method.toUpperCase() === selectedMethod || r.method.toUpperCase() === "ALL";
  });

  return (
    <main className="mx-auto p-6 sm:p-8 font-sans">
      {/* Page Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0B192C]">
            Routes List
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            View, filter by method, and test your deployed endpoints.
          </p>
        </div>

        <Link
          href="/dashboard/create"
          className="rounded-lg bg-[#0B192C] border border-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Create New Route
        </Link>
      </div>

      {/* Method Tabs (Unrefined Classic Tab Bar) */}
      <div className="mb-6 flex items-center border-b border-slate-300 gap-2 overflow-x-auto">
        {METHODS.map((m) => {
          const isActive = selectedMethod === m;
          const count =
            m === "ALL"
              ? routes.length
              : routes.filter((r) => r.method.toUpperCase() === m || r.method.toUpperCase() === "ALL").length;

          return (
            <button
              key={m}
              onClick={() => handleSelectMethod(m)}
              className={`px-3 py-2 text-xs font-semibold cursor-pointer border-b-2 -mb-px ${
                isActive
                  ? "border-[#0B192C] text-[#0B192C]"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
              }`}
            >
              <span>{m === "ALL" ? "All Methods" : m}</span>
              <span className="ml-1 text-[11px] font-normal text-slate-400">
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Routes List Container */}
      <div className="rounded-lg border border-slate-300 bg-white p-5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 className="text-sm font-semibold text-[#0B192C]">
            {selectedMethod === "ALL" ? "All Endpoints" : `${selectedMethod} Endpoints`} ({filteredRoutes.length})
          </h2>

          <button
            onClick={fetchRoutes}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-500">
            Loading routes from database...
          </div>
        ) : filteredRoutes.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-xs font-medium text-slate-600">
              No routes found for method {selectedMethod}.
            </p>
            <div className="mt-3">
              <Link
                href="/dashboard/create"
                className="rounded-lg bg-[#0B192C] border border-[#0B192C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Create a Route
              </Link>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredRoutes.map((route) => {
              const fullUrl = `${origin}/r${route.path}`;
              const isSelected = activeTestingId === route.id;

              return (
                <div
                  key={route.id}
                  className={`py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isSelected ? "bg-slate-50 -mx-2 px-2 rounded-lg" : ""
                  }`}
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg border border-slate-300 bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800">
                        {route.method}
                      </span>
                      <span className="text-xs font-semibold text-slate-800">
                        {route.name || route.path}
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        ({route.statusCode})
                      </span>
                    </div>

                    <div>
                      <code className="text-xs font-mono text-slate-700 select-all truncate">
                        {fullUrl}
                      </code>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => copyUrl(route)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      {copiedId === route.id ? "Copied" : "Copy URL"}
                    </button>

                    <button
                      onClick={() => handleTestRoute(route)}
                      disabled={isTesting}
                      className="rounded-lg bg-[#0B192C] border border-[#0B192C] px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                    >
                      {isTesting && activeTestingId === route.id ? "Testing..." : "Test"}
                    </button>

                    <Link
                      href={`/dashboard/test?routeId=${route.id}`}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100"
                    >
                      Open in Tester
                    </Link>

                    <button
                      onClick={() => handleDeleteRoute(route.id)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Test Response Box */}
      {testResponse && (
        <div className="mt-6 rounded-lg border border-slate-300 bg-white p-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-[#0B192C]">
                Response for /r{testResponse.path}
              </span>
              <span className="rounded-lg border border-slate-300 bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800">
                Status {testResponse.status}
              </span>
              <span className="font-mono text-xs text-slate-500">
                {testResponse.latency} ms
              </span>
            </div>

            <button
              onClick={() => setTestResponse(null)}
              className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="mt-4">
            <pre className="max-h-80 overflow-auto rounded-lg border border-slate-300 bg-slate-100 p-4 font-mono text-xs text-slate-900 leading-relaxed select-all">
              {typeof testResponse.data === "string"
                ? String(testResponse.data)
                : JSON.stringify(testResponse.data, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </main>
  );
}

export default function RoutesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-slate-400">Loading...</div>}>
      <RoutesListContent />
    </Suspense>
  );
}
