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

const METHODS = ["ALL", "GET", "POST"];

export default function RoutesPage() {
  const origin = useOrigin();

  const [selectedMethod, setSelectedMethod] = useState<string>("ALL");

  const [routes, setRoutes] = useState<MockRoute[]>([]);
  const [loading, setLoading] = useState(true);

  // Copy feedback
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
      const pendingMethod = sessionStorage.getItem("stringroute_filter_method");
      if (pendingMethod) {
        sessionStorage.removeItem("stringroute_filter_method");
        setSelectedMethod(pendingMethod);
        window.dispatchEvent(
          new CustomEvent("stringroute-active-method", { detail: pendingMethod })
        );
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

  const [search, setSearch] = useState("");

  // Filter routes based on selected method sub-menu
  const filteredRoutes = routes.filter((r) => {
    const matchesMethod =
      selectedMethod === "ALL" ||
      r.method.toUpperCase() === selectedMethod ||
      r.method.toUpperCase() === "ALL";

    const matchesSearch =
      r.name.toLowerCase().includes(search.toLowerCase());

    return matchesMethod && matchesSearch;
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
          className="rounded-lg bg-[#0B192C] border border-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-900"
        >
          Create New Route
        </Link>
      </div>

      {/* Method Tabs (Unrefined Classic Tab Bar) */}
      <div className="mb-6 flex items-center border-b border-blue-200 gap-2 overflow-x-auto">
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
              className={`px-3 py-2 text-xs font-semibold cursor-pointer border-b-2 -mb-px ${isActive
                ? "border-blue-700 text-blue-950"
                : "border-transparent text-slate-500 hover:text-blue-900 hover:border-blue-300"
                }`}
            >
              <span>{m === "ALL" ? "All Methods" : m === "GET" ? "GET (Fetch)" : m}</span>
              <span className="ml-1 text-[11px] font-normal text-slate-400">
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Routes List Container */}
      <div className="rounded-lg border border-blue-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-100 pb-3">
          <h2 className="text-sm font-semibold text-[#0B192C]">
            {selectedMethod === "ALL"
              ? "All Endpoints"
              : selectedMethod === "GET"
                ? "GET (Fetch) Endpoints"
                : `${selectedMethod} Endpoints`}{" "}
            ({filteredRoutes.length})
          </h2>

          <div className="flex items-center gap-2">
            {filteredRoutes.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  downloadJsonFile(
                    filteredRoutes,
                    `stringroute-${selectedMethod.toLowerCase()}-routes`
                  )
                }
                className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-900 hover:bg-blue-100 cursor-pointer"
              >
                Export as JSON
              </button>
            )}

            <button
              onClick={fetchRoutes}
              className="rounded-lg border border-blue-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-blue-50 cursor-pointer"
            >
              Refresh
            </button>
          </div>
        </div>
        <div className="search-bar flex flex-wrap items-center justify-between gap-2 border-b border-blue-100 pb-3 mt-2">
          <input
            type="text"
            className="text border px-3 py-1 rounded-md"
            placeholder="Search Routes"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />        </div>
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
                className="rounded-lg bg-[#0B192C] border border-[#0B192C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-900"
              >
                Create a Route
              </Link>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-blue-100">
            {filteredRoutes.map((route) => {
              const fullUrl = `${origin}/r${route.path}`;
              const isGet = route.method.toUpperCase() === "GET";

              return (
                <div
                  key={route.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-lg border px-2 py-0.5 font-mono text-xs font-bold ${isGet
                          ? "border-blue-200 bg-blue-50 text-blue-900"
                          : "border-sky-200 bg-sky-50 text-sky-900"
                          }`}
                      >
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
                      <code className="text-xs font-mono text-blue-900/80 select-all truncate">
                        {fullUrl}
                      </code>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() => copyUrl(route)}
                      className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs text-slate-700 hover:bg-blue-50 cursor-pointer"
                    >
                      {copiedId === route.id ? "Copied" : "Copy URL"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        downloadJsonFile(
                          route.responseJson,
                          route.name || route.path || "route"
                        )
                      }
                      className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900 hover:bg-blue-100 cursor-pointer"
                    >
                      Export as JSON
                    </button>

                    <Link
                      href="/dashboard/test"
                      onClick={() => {
                        if (typeof window !== "undefined") {
                          sessionStorage.setItem("stringroute_test_route_id", route.id);
                        }
                      }}
                      className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs text-slate-700 hover:bg-blue-50"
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
    </main>
  );
}
