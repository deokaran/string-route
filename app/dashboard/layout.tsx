import { Suspense } from "react";
import SideMenu from "../components/side-menu";
import Navbar from "../components/navbar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 font-sans text-slate-800">
      <Suspense fallback={<div className="w-64 border-r border-slate-200 bg-white" />}>
        <SideMenu />
      </Suspense>
      <div className="flex flex-1 flex-col overflow-hidden">
        <Navbar />
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
