import React from "react";
import Sidebar from "@/components/Sidebar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-bg text-ink">
      <Sidebar />
      <main className="flex-1 min-w-0 overflow-x-hidden min-h-screen">
        {children}
      </main>
    </div>
  );
}
