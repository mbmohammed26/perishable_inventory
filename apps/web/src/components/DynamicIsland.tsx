"use client";

import React, { useState } from "react";
import { ClockStatus, advanceClock, resetClock, setClockDate } from "@/lib/api";
import { Clock, FastForward, RotateCcw, Calendar, Sparkles } from "lucide-react";

interface DynamicIslandProps {
  clock: ClockStatus | null;
  onClockUpdated: () => void;
}

export function DynamicIsland({ clock, onClockUpdated }: DynamicIslandProps) {
  const [loading, setLoading] = useState(false);
  const [customDate, setCustomDate] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleAdvance = async (days: number) => {
    setLoading(true);
    try {
      const res = await advanceClock(days);
      showToast(
        `⏱️ Advanced +${days}d: ${res.recalculation.batchesUpdated} prices recalculated, ${res.recalculation.batchesExpired} newly expired.`
      );
      onClockUpdated();
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setLoading(true);
    try {
      await resetClock();
      showToast("🔄 Reverted simulation clock to real calendar time.");
      onClockUpdated();
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSetCustomDate = async () => {
    if (!customDate) return;
    setLoading(true);
    try {
      const iso = new Date(customDate).toISOString();
      await setClockDate(iso);
      showToast(`📅 Virtual clock set to ${customDate}`);
      setShowDatePicker(false);
      onClockUpdated();
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const effectiveDateObj = clock?.effectiveDate ? new Date(clock.effectiveDate) : new Date();
  const formattedDate = effectiveDateObj.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const formattedTime = effectiveDateObj.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="sticky top-4 z-40 w-full flex flex-col items-center px-4 pointer-events-none">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="pointer-events-auto mb-2 px-4 py-2 rounded-2xl bg-neutral-900/90 text-white text-xs font-medium shadow-xl border border-white/10 backdrop-blur-xl animate-in slide-in-from-top-2 duration-200">
          {toastMessage}
        </div>
      )}

      {/* Floating Apple-Style Pill */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-2 p-1.5 px-3 rounded-full bg-white/80 dark:bg-neutral-950/80 border border-black/10 dark:border-white/15 shadow-xl shadow-black/5 dark:shadow-black/40 backdrop-blur-2xl transition-all">
        {/* Clock Indicator */}
        <div className="flex items-center gap-2 px-2.5 py-1 text-xs font-medium text-neutral-800 dark:text-neutral-200">
          <span className="relative flex h-2.5 w-2.5">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                clock?.isSimulated ? "bg-amber-400" : "bg-emerald-400"
              }`}
            />
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                clock?.isSimulated ? "bg-amber-500" : "bg-emerald-500"
              }`}
            />
          </span>
          <Clock className="w-3.5 h-3.5 text-neutral-500" />
          <span className="font-semibold tracking-tight">{formattedDate}</span>
          <span className="text-neutral-400 text-[11px] font-mono">{formattedTime}</span>
          {clock?.isSimulated && (
            <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              Simulated
            </span>
          )}
        </div>

        <div className="h-4 w-px bg-neutral-200 dark:bg-neutral-800 hidden sm:block" />

        {/* Action Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => handleAdvance(1)}
            disabled={loading}
            className="px-2.5 py-1 text-xs font-semibold rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
          >
            +1 Day
          </button>
          <button
            onClick={() => handleAdvance(3)}
            disabled={loading}
            className="px-2.5 py-1 text-xs font-semibold rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
          >
            +3 Days
          </button>
          <button
            onClick={() => handleAdvance(7)}
            disabled={loading}
            className="px-2.5 py-1 text-xs font-semibold rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
          >
            +7 Days
          </button>

          {/* Date Picker Toggle */}
          <button
            onClick={() => setShowDatePicker(!showDatePicker)}
            className="p-1.5 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition-colors cursor-pointer"
            title="Set Custom Date"
          >
            <Calendar className="w-3.5 h-3.5" />
          </button>

          {clock?.isSimulated && (
            <button
              onClick={handleReset}
              disabled={loading}
              className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 active:scale-95 transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Popover Custom Date Picker */}
      {showDatePicker && (
        <div className="pointer-events-auto mt-2 p-3 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl backdrop-blur-2xl flex items-center gap-2 animate-in fade-in zoom-in-95">
          <input
            type="datetime-local"
            value={customDate}
            onChange={(e) => setCustomDate(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-900 dark:text-white outline-none focus:ring-1 focus:ring-blue-500"
          />
          <button
            onClick={handleSetCustomDate}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-black dark:bg-white text-white dark:text-black hover:opacity-90 transition-opacity cursor-pointer"
          >
            Apply
          </button>
          <button
            onClick={() => setShowDatePicker(false)}
            className="px-2 text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-white cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
