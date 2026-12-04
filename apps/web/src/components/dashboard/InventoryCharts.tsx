"use client";

import React, { useMemo, useState } from "react";
import { BatchItem } from "@/lib/api";

interface InventoryChartsProps {
  batches: BatchItem[];
}

interface BarGroup {
  label: string;
  regularUnits: number;
  markdownUnits: number;
}

export function InventoryCharts({ batches }: InventoryChartsProps) {
  const [chartMode, setChartMode] = useState<"HORIZON" | "DEPARTMENT">("HORIZON");

  const activeBatches = useMemo(
    () => batches.filter((b) => b.status !== "DISPOSED" && b.currentQuantity > 0),
    [batches]
  );

  // Build stacked capsule bar groups
  const barGroups: BarGroup[] = useMemo(() => {
    if (chartMode === "HORIZON") {
      const buckets: BarGroup[] = [
        { label: "Expired", regularUnits: 0, markdownUnits: 0 },
        { label: "Today–1d", regularUnits: 0, markdownUnits: 0 },
        { label: "2–3 Days", regularUnits: 0, markdownUnits: 0 },
        { label: "4–7 Days", regularUnits: 0, markdownUnits: 0 },
        { label: "8–14 Days", regularUnits: 0, markdownUnits: 0 },
        { label: "15+ Days", regularUnits: 0, markdownUnits: 0 },
      ];

      for (const b of activeBatches) {
        let idx = 5;
        if (b.daysRemaining < 0 || b.status === "EXPIRED") idx = 0;
        else if (b.daysRemaining <= 1) idx = 1;
        else if (b.daysRemaining <= 3) idx = 2;
        else if (b.daysRemaining <= 7) idx = 3;
        else if (b.daysRemaining <= 14) idx = 4;

        if (b.activeDiscount > 0 || b.daysRemaining < 0) {
          buckets[idx].markdownUnits += b.currentQuantity;
        } else {
          buckets[idx].regularUnits += b.currentQuantity;
        }
      }
      return buckets;
    }

    // By Department
    const map = new Map<string, BarGroup>();
    for (const b of activeBatches) {
      const dept = b.categoryName || "Other";
      const existing = map.get(dept) || { label: dept, regularUnits: 0, markdownUnits: 0 };
      if (b.activeDiscount > 0 || b.daysRemaining < 0) {
        existing.markdownUnits += b.currentQuantity;
      } else {
        existing.regularUnits += b.currentQuantity;
      }
      map.set(dept, existing);
    }
    const list = Array.from(map.values());
    return list.length > 0 ? list.slice(0, 6) : [{ label: "No Stock", regularUnits: 0, markdownUnits: 0 }];
  }, [activeBatches, chartMode]);

  const maxTotal = Math.max(
    10,
    ...barGroups.map((g) => g.regularUnits + g.markdownUnits)
  );

  // Right card: Shelf Health Breakdown
  const healthSummary = useMemo(() => {
    let fresh = 0;
    let discounted = 0;
    let critical = 0;
    let expired = 0;

    for (const b of activeBatches) {
      if (b.health === "EXPIRED" || b.daysRemaining < 0) {
        expired += b.currentQuantity;
      } else if (b.health === "CRITICAL") {
        critical += b.currentQuantity;
      } else if (b.activeDiscount > 0 || b.health === "EXPIRING_SOON" || b.health === "ATTENTION") {
        discounted += b.currentQuantity;
      } else {
        fresh += b.currentQuantity;
      }
    }

    const total = Math.max(1, fresh + discounted + critical + expired);
    return {
      totalUnits: fresh + discounted + critical + expired,
      items: [
        {
          label: "Fresh Stock",
          units: fresh,
          pct: Math.round((fresh / total) * 100),
          dot: "bg-[#8B5CF6]",
          bar: "bg-[#8B5CF6]",
          note: "Full shelf price",
        },
        {
          label: "On Markdown",
          units: discounted,
          pct: Math.round((discounted / total) * 100),
          dot: "bg-[#F59E0B]",
          bar: "bg-[#F59E0B]",
          note: "20%–50% off",
        },
        {
          label: "Last-Day Clearance",
          units: critical,
          pct: Math.round((critical / total) * 100),
          dot: "bg-orange-500",
          bar: "bg-orange-500",
          note: "Up to 80% off",
        },
        {
          label: "Expired — Pull Now",
          units: expired,
          pct: Math.round((expired / total) * 100),
          dot: "bg-rose-500",
          bar: "bg-rose-500",
          note: "Blocked at checkout",
        },
      ],
    };
  }, [activeBatches]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left 65%: Capsule Stacked Bar Chart (Reference Style) */}
      <div className="lg:col-span-8 rounded-2xl bg-white border border-[#ECEEF2] p-5 sm:p-6 shadow-[0_1px_3px_rgba(16,24,40,0.04)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="text-base font-bold text-[#111827]">Shelf Stock Overview</h2>
            <div className="flex items-center gap-3 text-xs text-[#6B7280]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#8B5CF6]" />
                Regular Price
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
                Markdown / Expiring
              </span>
            </div>
          </div>

          {/* Segmented Pill Switcher */}
          <div className="inline-flex items-center p-1 rounded-full bg-[#F7F8FA] border border-[#ECEEF2] self-start">
            <button
              type="button"
              onClick={() => setChartMode("HORIZON")}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                chartMode === "HORIZON"
                  ? "bg-[#7C3AED] text-white shadow-xs"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              By Days Left
            </button>
            <button
              type="button"
              onClick={() => setChartMode("DEPARTMENT")}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                chartMode === "DEPARTMENT"
                  ? "bg-[#7C3AED] text-white shadow-xs"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              By Department
            </button>
          </div>
        </div>

        {/* Capsule Stacked Bars */}
        <div className="relative pt-2">
          {/* Subtle horizontal reference grid */}
          <div className="absolute inset-x-0 top-2 bottom-7 flex flex-col justify-between pointer-events-none">
            {[1, 0.75, 0.5, 0.25, 0].map((tick) => (
              <div key={tick} className="flex items-center gap-3">
                <span className="w-7 text-[10px] text-[#9CA3AF] tabular-nums text-right">
                  {Math.round(maxTotal * tick)}
                </span>
                <div className="flex-1 border-b border-dashed border-[#F1F2F6]" />
              </div>
            ))}
          </div>

          {/* Columns */}
          <div className="relative pl-10 h-52 flex items-end justify-around gap-2 sm:gap-4 pb-7">
            {barGroups.map((group) => {
              const total = group.regularUnits + group.markdownUnits;
              const regPct = Math.round((group.regularUnits / maxTotal) * 100);
              const mdPct = Math.round((group.markdownUnits / maxTotal) * 100);

              return (
                <div
                  key={group.label}
                  className="flex-1 flex flex-col items-center h-full justify-end group relative"
                >
                  {/* Hover Tooltip */}
                  <div className="opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity absolute -top-2 z-10 px-2.5 py-1.5 rounded-xl bg-[#111117] text-white text-[11px] font-medium whitespace-nowrap shadow-lg">
                    <span className="font-bold">{total} units</span>
                    {group.markdownUnits > 0 && (
                      <span className="text-amber-300"> · {group.markdownUnits} markdown</span>
                    )}
                  </div>

                  {/* Stacked Rounded Capsules */}
                  <div className="w-3 sm:w-3.5 h-full flex flex-col justify-end items-center gap-1">
                    {group.regularUnits > 0 && (
                      <div
                        style={{ height: `${Math.max(8, regPct)}%` }}
                        className="w-full rounded-full bg-[#8B5CF6] group-hover:bg-[#7C3AED] transition-all"
                      />
                    )}
                    {group.markdownUnits > 0 && (
                      <div
                        style={{ height: `${Math.max(8, mdPct)}%` }}
                        className="w-full rounded-full bg-[#F59E0B] group-hover:bg-[#D97706] transition-all"
                      />
                    )}
                    {total === 0 && (
                      <div className="w-full h-1.5 rounded-full bg-[#F1F2F6]" />
                    )}
                  </div>

                  {/* X-axis label */}
                  <span className="absolute -bottom-0.5 text-[11px] font-medium text-[#6B7280] truncate max-w-[76px] text-center">
                    {group.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right 35%: Shelf Health Breakdown */}
      <div className="lg:col-span-4 rounded-2xl bg-white border border-[#ECEEF2] p-5 sm:p-6 shadow-[0_1px_3px_rgba(16,24,40,0.04)] flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-bold text-[#111827]">Shelf Health</h2>
            <span className="text-xs font-semibold text-[#7C3AED] bg-violet-50 px-2.5 py-0.5 rounded-full tabular-nums">
              {healthSummary.totalUnits} units
            </span>
          </div>
          <p className="text-xs text-[#6B7280] mb-5">
            Live breakdown of everything currently on your shelves.
          </p>

          <div className="space-y-4">
            {healthSummary.items.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-semibold text-[#111827]">
                    <span className={`h-2.5 w-2.5 rounded-full ${row.dot}`} />
                    {row.label}
                  </span>
                  <span className="tabular-nums font-bold text-[#111827]">
                    {row.units}{" "}
                    <span className="font-medium text-[#9CA3AF]">({row.pct}%)</span>
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                  <div
                    style={{ width: `${row.pct}%` }}
                    className={`h-full rounded-full ${row.bar} transition-all duration-300`}
                  />
                </div>
                <p className="text-[11px] text-[#9CA3AF]">{row.note}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
