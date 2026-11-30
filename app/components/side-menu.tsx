"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";

const METHODS = ["ALL", "GET", "POST", "PUT", "DELETE", "PATCH"];

export default function SideMenu() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [activeMethod, setActiveMethod] = useState<string>(() => {
    return (searchParams.get("method") || "ALL").toUpperCase();
  });

  const isCreatePage = pathname === "/dashboard/create";
  const isRoutesPage = pathname === "/dashboard" || pathname === "/dashboard/routes";
  const isTestPage = pathname === "/dashboard/test";
  const isProfilePage = pathname === "/dashboard/profile";

  // Listen for method changes from the Routes List tabs
  useEffect(() => {
    function handleActiveMethod(e: Event) {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        setActiveMethod(customEvent.detail);
      }
    }
    window.addEventListener("stringroute-active-method", handleActiveMethod);
    return () => {
      window.removeEventListener("stringroute-active-method", handleActiveMethod);
    };
  }, []);

  function handleMethodClick(m: string) {
    setActiveMethod(m);
    if (pathname === "/dashboard") {
      window.dispatchEvent(
        new CustomEvent("stringroute-filter-method", { detail: m })
      );
      if (typeof window !== "undefined" && window.location.search) {
        window.history.replaceState({}, "", window.location.pathname);
      }
    } else {
      router.push(`/dashboard?method=${m}`);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    if (typeof window !== "undefined") {
      localStorage.removeItem("stringroute_user");
    }
    router.push("/login");
  }

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-slate-300 bg-white font-sans text-slate-800">
      {/* Brand Header */}
      <div className="flex h-14 items-center border-b border-slate-300 px-5">
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="text-base font-bold tracking-tight text-[#0B192C]">
            StringRoute
          </span>
        </Link>
      </div>

      {/* Navigation Section */}
      <div className="flex-1 overflow-y-auto px-4 py-5">
        <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Navigation
        </p>

        <nav className="space-y-1">
          {/* 1. Create Route Page Link */}
          <Link
            href="/dashboard/create"
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium ${
              isCreatePage
                ? "bg-[#0B192C] font-semibold text-white"
                : "text-slate-700 hover:bg-slate-100 hover:text-black"
            }`}
          >
            <span>Create Route</span>
            <span className="text-xs text-slate-400">+</span>
          </Link>

          {/* 2. Routes List Main Link */}
          <Link
            href="/dashboard"
            onClick={() => handleMethodClick("ALL")}
            className={`mt-2 flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium ${
              isRoutesPage && activeMethod === "ALL"
                ? "bg-[#0B192C] font-semibold text-white"
                : "text-slate-700 hover:bg-slate-100 hover:text-black"
            }`}
          >
            <span>Routes List</span>
          </Link>

          {/* Sub Menu for Different Methods */}
          <div className="pt-2 pl-3">
            <p className="mb-1.5 px-2 text-[11px] font-medium text-slate-400">
              Filter By Method
            </p>
            <div className="space-y-0.5 border-l border-slate-300 pl-2">
              {METHODS.map((m) => {
                const isActive = isRoutesPage && activeMethod === m;

                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleMethodClick(m)}
                    className={`block w-full text-left rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                      isActive
                        ? "bg-slate-200 font-semibold text-[#0B192C]"
                        : "text-slate-600 hover:bg-slate-100 hover:text-black"
                    }`}
                  >
                    {m === "ALL" ? "All Methods" : `${m} Requests`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Test Route Page Link */}
          <Link
            href="/dashboard/test"
            className={`mt-3 flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium ${
              isTestPage
                ? "bg-[#0B192C] font-semibold text-white"
                : "text-slate-700 hover:bg-slate-100 hover:text-black"
            }`}
          >
            <span>Test Route</span>
          </Link>

          {/* 4. Profile Page Link (in the last) */}
          <Link
            href="/dashboard/profile"
            className={`mt-2 flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium ${
              isProfilePage
                ? "bg-[#0B192C] font-semibold text-white"
                : "text-slate-700 hover:bg-slate-100 hover:text-black"
            }`}
          >
            <span>Profile</span>
          </Link>
        </nav>
      </div>

      {/* Footer / Sign Out */}
      <div className="border-t border-slate-300 p-4">
        <button
          onClick={handleLogout}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-center text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}
