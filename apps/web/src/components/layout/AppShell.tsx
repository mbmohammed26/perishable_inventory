"use client";

import React, { useState } from "react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { useStore } from "@/context/StoreContext";
import { InwardBatchModal } from "@/components/InwardBatchModal";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const {
    products,
    inwardModalOpen,
    setInwardModalOpen,
    refreshAll,
    toasts,
    dismissToast,
  } = useStore();

  return (
    <div className="min-h-screen flex bg-[#F7F8FA]">
      {/* Persistent Obsidian Sidebar */}
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      {/* Main Light Workspace */}
      <div className="flex-1 flex flex-col lg:pl-60 min-w-0">
        <TopBar onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Global Receive Delivery Modal */}
      <InwardBatchModal
        isOpen={inwardModalOpen}
        onClose={() => setInwardModalOpen(false)}
        products={products}
        onBatchCreated={refreshAll}
      />

      {/* Global Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-2xl shadow-lg border text-xs font-medium transition-all ${
                toast.tone === "error"
                  ? "bg-rose-600 text-white border-rose-500"
                  : toast.tone === "success"
                  ? "bg-[#111117] text-white border-white/10"
                  : "bg-white text-[#111827] border-[#ECEEF2]"
              }`}
            >
              {toast.tone === "error" ? (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-200" />
              ) : toast.tone === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              ) : (
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#7C3AED]" />
              )}
              <span className="flex-1 leading-relaxed">{toast.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="opacity-60 hover:opacity-100 cursor-pointer"
                aria-label="Dismiss message"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
