"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

const emptySubscribe = () => () => {};

function useUserEmail() {
  return useSyncExternalStore(
    emptySubscribe,
    () => {
      try {
        const stored = localStorage.getItem("stringroute_user");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.email) return String(parsed.email);
        }
      } catch {
        // ignore
      }
      return "";
    },
    () => ""
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const userEmail = useUserEmail();

  const pageTitle =
    pathname === "/dashboard/create"
      ? "Create Route"
      : pathname === "/dashboard/test"
      ? "Test Route"
      : pathname === "/dashboard/profile"
      ? "Profile"
      : "Routes List";

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-300 bg-white px-6 font-sans">
      <div className="flex items-center gap-2 text-xs">
        <span className="text-slate-400">stringroute</span>
        <span className="text-slate-300">/</span>
        <span className="font-semibold text-[#0B192C]">{pageTitle}</span>
      </div>

      <div className="flex items-center gap-4 text-xs">
        {userEmail && (
          <span className="text-slate-500 font-medium">
            {userEmail}
          </span>
        )}
      </div>
    </header>
  );
}
