"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import {
  LayoutGrid,
  ShoppingBag,
  Package,
  ClipboardList,
  ChevronDown,
  ChevronUp,
  Store,
  X,
} from "lucide-react";

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const { batches, salvageReport } = useStore();
  const [dashboardOpen, setDashboardOpen] = useState(true);

  const expiredCount = batches.filter(
    (b) => (b.status === "EXPIRED" || b.daysRemaining < 0) && b.currentQuantity > 0
  ).length;
  const expiringCount = salvageReport?.batchesExpiringWithin3DaysCount ?? 0;

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#111117] text-[#A1A1AA] select-none">
      {/* Brand Wordmark */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-white/[0.06]">
        <Link
          href="/"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 group"
        >
          <div className="h-8 w-8 rounded-xl bg-[#7C3AED] flex items-center justify-center shadow-lg shadow-[#7C3AED]/25">
            <Store className="w-4 h-4 text-white" />
          </div>
          <div className="leading-tight">
            <span className="text-white font-extrabold tracking-tight text-base block">
              FreshStock
            </span>
            <span className="text-[10px] font-medium text-[#71717A] tracking-wide">
              Grocery Manager
            </span>
          </div>
        </Link>
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-[#71717A] hover:text-white hover:bg-white/10"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto">
        {/* Dashboard Collapsible Group (matches reference recessed container + violet active pill) */}
        <div>
          <button
            type="button"
            onClick={() => setDashboardOpen((v) => !v)}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-white/90 hover:bg-white/[0.05] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <LayoutGrid className="w-4 h-4 text-[#A1A1AA]" />
              <span>Dashboard</span>
            </span>
            {dashboardOpen ? (
              <ChevronUp className="w-4 h-4 text-[#71717A]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#71717A]" />
            )}
          </button>

          {dashboardOpen && (
            <div className="mt-1.5 p-1.5 rounded-xl bg-[#0A0A0F] border border-white/[0.04] space-y-1">
              <Link
                href="/"
                onClick={onCloseMobile}
                className={`block px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive("/")
                    ? "bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/25"
                    : "text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                Store Overview
              </Link>
              <Link
                href="/analytics"
                onClick={onCloseMobile}
                className={`block px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive("/analytics")
                    ? "bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/25"
                    : "text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                Savings &amp; Waste
              </Link>
            </div>
          )}
        </div>

        <div className="pt-2 space-y-1">
          <Link
            href="/pos"
            onClick={onCloseMobile}
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              isActive("/pos")
                ? "bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/25"
                : "text-[#A1A1AA] hover:text-white hover:bg-white/[0.05]"
            }`}
          >
            <span className="flex items-center gap-3">
              <ShoppingBag className="w-4 h-4" />
              <span>Checkout Register</span>
            </span>
            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                isActive("/pos")
                  ? "bg-white/20 text-white"
                  : "bg-white/[0.06] text-[#A1A1AA]"
              }`}
            >
              POS
            </span>
          </Link>

          <Link
            href="/inventory"
            onClick={onCloseMobile}
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              isActive("/inventory")
                ? "bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/25"
                : "text-[#A1A1AA] hover:text-white hover:bg-white/[0.05]"
            }`}
          >
            <span className="flex items-center gap-3">
              <Package className="w-4 h-4" />
              <span>Stock &amp; Expiry</span>
            </span>
            {(expiredCount > 0 || expiringCount > 0) && (
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                  expiredCount > 0
                    ? "bg-rose-500/20 text-rose-300"
                    : "bg-amber-500/20 text-amber-300"
                }`}
              >
                {expiredCount > 0 ? `${expiredCount} pull` : `${expiringCount} soon`}
              </span>
            )}
          </Link>

          <Link
            href="/audit"
            onClick={onCloseMobile}
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              isActive("/audit")
                ? "bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/25"
                : "text-[#A1A1AA] hover:text-white hover:bg-white/[0.05]"
            }`}
          >
            <span className="flex items-center gap-3">
              <ClipboardList className="w-4 h-4" />
              <span>Store Activity</span>
            </span>
          </Link>
        </div>
      </nav>

      {/* Bottom Store Status */}
      <div className="p-4 border-t border-white/[0.06]">
        <div className="rounded-xl bg-[#0A0A0F] border border-white/[0.05] p-3">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-xs font-semibold text-white">Auto-Markdowns On</span>
          </div>
          <p className="text-[11px] text-[#71717A] mt-1 leading-snug">
            Prices update daily &amp; expired items are blocked at checkout.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 z-30">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10 shadow-2xl">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
