"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { advanceClock, resetClock, setClockDate } from "@/lib/api";
import {
  Search,
  Calendar,
  RefreshCw,
  Plus,
  Menu,
  RotateCcw,
  ChevronDown,
  FastForward,
} from "lucide-react";

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    clock,
    loading,
    globalSearch,
    setGlobalSearch,
    setInwardModalOpen,
    refreshAll,
    notify,
  } = useStore();

  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [customDate, setCustomDate] = useState("");
  const [clockBusy, setClockBusy] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setDateMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const effectiveDateObj = clock?.effectiveDate ? new Date(clock.effectiveDate) : new Date();
  const formattedDate = effectiveDateObj.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const handleAdvance = async (days: number) => {
    setClockBusy(true);
    try {
      const res = await advanceClock(days);
      notify(
        `Moved forward +${days} ${days === 1 ? "day" : "days"}: ${res.recalculation.batchesUpdated} prices updated, ${res.recalculation.batchesExpired} expired.`,
        "info"
      );
      await refreshAll();
    } catch (err: any) {
      notify(err.message || "Could not update store date", "error");
    } finally {
      setClockBusy(false);
    }
  };

  const handleReset = async () => {
    setClockBusy(true);
    try {
      await resetClock();
      notify("Store date returned to today.", "success");
      setDateMenuOpen(false);
      await refreshAll();
    } catch (err: any) {
      notify(err.message || "Could not reset date", "error");
    } finally {
      setClockBusy(false);
    }
  };

  const handleSetCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customDate) return;
    setClockBusy(true);
    try {
      await setClockDate(new Date(`${customDate}T12:00:00.000Z`).toISOString());
      notify(`Store date set to ${customDate}.`, "info");
      setDateMenuOpen(false);
      await refreshAll();
    } catch (err: any) {
      notify(err.message || "Could not set date", "error");
    } finally {
      setClockBusy(false);
    }
  };

  const handleSearchChange = (val: string) => {
    setGlobalSearch(val);
    if (val.trim() && pathname === "/analytics") {
      router.push("/inventory");
    }
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#ECEEF2] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu + Global Search */}
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search products, lot numbers, departments..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#F7F8FA] border border-[#ECEEF2] text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:bg-white focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/15 transition-all"
          />
        </div>
      </div>

      {/* Right: Store Date Control, Refresh, Add Delivery */}
      <div className="flex items-center gap-2.5">
        {/* Store Date / Test Future Dates Popover */}
        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setDateMenuOpen((v) => !v)}
            className={`h-10 px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              clock?.isSimulated
                ? "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100/70"
                : "bg-[#F7F8FA] border-[#ECEEF2] text-[#374151] hover:bg-[#F3F4F6]"
            }`}
            title="Test future dates to preview upcoming markdowns"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                clock?.isSimulated ? "bg-amber-500" : "bg-emerald-500"
              }`}
            />
            <Calendar className="w-3.5 h-3.5 text-[#6B7280] hidden sm:block" />
            <span className="tabular-nums">{formattedDate}</span>
            {clock?.isSimulated && (
              <span className="hidden md:inline text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-amber-200/70 text-amber-900">
                Preview
              </span>
            )}
            <ChevronDown className="w-3.5 h-3.5 text-[#9CA3AF]" />
          </button>

          {dateMenuOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white border border-[#ECEEF2] shadow-xl shadow-black/10 p-4 z-40">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
                  <FastForward className="w-3.5 h-3.5 text-[#7C3AED]" />
                  Preview Upcoming Days
                </span>
                {clock?.isSimulated && (
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={clockBusy}
                    className="text-[11px] font-semibold text-[#7C3AED] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Today
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#6B7280] mb-3 leading-relaxed">
                Step the store calendar forward to see automatic price markdowns and expired item alerts.
              </p>

              <div className="grid grid-cols-3 gap-2 mb-3">
                {[1, 3, 7].map((days) => (
                  <button
                    key={days}
                    type="button"
                    disabled={clockBusy}
                    onClick={() => handleAdvance(days)}
                    className="py-2 rounded-xl bg-[#F7F8FA] hover:bg-[#7C3AED] hover:text-white border border-[#ECEEF2] text-xs font-semibold text-[#111827] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    +{days} {days === 1 ? "Day" : "Days"}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSetCustom} className="pt-3 border-t border-[#ECEEF2] flex gap-2">
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#F7F8FA] border border-[#ECEEF2] text-xs text-[#111827] focus:outline-none focus:border-[#7C3AED]"
                />
                <button
                  type="submit"
                  disabled={clockBusy || !customDate}
                  className="px-3 py-1.5 rounded-lg bg-[#111117] text-white text-xs font-semibold hover:bg-[#272732] disabled:opacity-40 cursor-pointer"
                >
                  Go
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Refresh Button */}
        <button
          type="button"
          onClick={() => refreshAll()}
          className="h-10 w-10 rounded-xl border border-[#ECEEF2] bg-white hover:bg-[#F7F8FA] text-[#6B7280] hover:text-[#111827] flex items-center justify-center transition-colors cursor-pointer"
          title="Refresh store data"
          aria-label="Refresh store data"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-[#7C3AED]" : ""}`} />
        </button>

        {/* Primary CTA: Add Delivery */}
        <button
          type="button"
          onClick={() => setInwardModalOpen(true)}
          className="h-10 px-4 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-sm shadow-[#7C3AED]/25 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add Delivery</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>
    </header>
  );
}
