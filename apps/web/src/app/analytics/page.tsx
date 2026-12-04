"use client";

import React, { useMemo } from "react";
import { useStore } from "@/context/StoreContext";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { Tag, ShieldCheck, Layers } from "lucide-react";

const MARKDOWN_RULES = [
  {
    window: "More than 7 days left",
    discount: "Regular Price",
    pill: "bg-emerald-50 text-emerald-700",
    description: "Fresh stock sells at normal shelf price.",
  },
  {
    window: "4 to 7 days left",
    discount: "20% Off",
    pill: "bg-violet-50 text-[#7C3AED]",
    description: "Gentle early markdown to speed up shelf turnover.",
  },
  {
    window: "1 to 3 days left",
    discount: "50% Off",
    pill: "bg-amber-100 text-amber-800",
    description: "Half-price clearance so shoppers pick it up before spoilage.",
  },
  {
    window: "Final day (0 days left)",
    discount: "80% Off",
    pill: "bg-orange-100 text-orange-700",
    description: "Same-day clearance to recover cost before closing.",
  },
  {
    window: "Past sell-by date",
    discount: "Blocked at Register",
    pill: "bg-rose-100 text-rose-700",
    description: "Register automatically stops the sale and alerts staff to pull it.",
  },
];

export default function AnalyticsPage() {
  const { batches, salvageReport } = useStore();

  const departmentBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { name: string; totalUnits: number; discountedUnits: number; value: number; isDiscountable: boolean }
    >();

    for (const b of batches) {
      if (b.status === "DISPOSED") continue;
      const entry = map.get(b.categoryName) || {
        name: b.categoryName,
        totalUnits: 0,
        discountedUnits: 0,
        value: 0,
        isDiscountable: b.isDiscountable,
      };
      entry.totalUnits += b.currentQuantity;
      if (b.activeDiscount > 0) entry.discountedUnits += b.currentQuantity;
      entry.value += b.currentQuantity * b.currentPrice;
      map.set(b.categoryName, entry);
    }

    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [batches]);

  const netSales = salvageReport?.totalNetRevenue ?? 0;
  const salvaged = salvageReport?.totalSalvagedRevenue ?? 0;
  const loss = salvageReport?.totalSpoilageLoss ?? 0;
  const rate = salvageReport?.salvageRatePercentage ?? 100;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">
          Savings &amp; Waste
        </h1>
        <p className="text-sm text-[#6B7280] mt-0.5">
          See how much money automatic expiry markdowns are saving your store.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          variant="hero"
          label="Saved from Waste"
          value={`$${salvaged.toFixed(2)}`}
          badgeText={`${rate.toFixed(1)}% saved`}
          badgeTone="emerald"
          helperText="Recovered value"
          progressPercent={rate}
          ringColor="#F59E0B"
        />

        <KpiCard
          label="Total Register Sales"
          value={`$${netSales.toFixed(2)}`}
          badgeText={`${salvageReport?.totalTransactionsCount ?? 0} orders`}
          badgeTone="violet"
          helperText="Completed"
          progressPercent={netSales > 0 ? 100 : 0}
          ringColor="#8B5CF6"
        />

        <KpiCard
          label="Discounted Units Sold"
          value={`${salvageReport?.totalUnitsSoldAtMarkdown ?? 0}`}
          badgeText="Cleared"
          badgeTone="amber"
          helperText="Before expiry"
          progressPercent={rate}
          ringColor="#F59E0B"
        />

        <KpiCard
          label="Expired Write-Offs"
          value={`$${loss.toFixed(2)}`}
          badgeText="Lost stock"
          badgeTone="rose"
          helperText="Pulled from shelf"
          progressPercent={salvaged + loss > 0 ? (loss / (salvaged + loss)) * 100 : 0}
          ringColor="#EF4444"
          direction="down"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Store Markdown Schedule */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#ECEEF2] p-6 shadow-[0_1px_3px_rgba(16,24,40,0.04)]">
          <div className="flex items-center gap-2 mb-1">
            <Tag className="w-4 h-4 text-[#7C3AED]" />
            <h2 className="text-base font-bold text-[#111827]">Automatic Markdown Schedule</h2>
          </div>
          <p className="text-xs text-[#6B7280] mb-5">
            Shelf prices drop automatically as sell-by dates get closer. No manual re-stickering required.
          </p>

          <div className="divide-y divide-[#F1F2F6]">
            {MARKDOWN_RULES.map((rule) => (
              <div key={rule.window} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#111827]">{rule.window}</p>
                  <p className="text-xs text-[#6B7280] mt-0.5">{rule.description}</p>
                </div>
                <span
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-bold ${rule.pill}`}
                >
                  {rule.discount}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 p-3.5 rounded-xl bg-[#F7F8FA] border border-[#ECEEF2] flex items-start gap-2.5 text-xs text-[#374151]">
            <ShieldCheck className="w-4 h-4 text-[#7C3AED] shrink-0 mt-0.5" />
            <span>
              <strong>Safety Exempt Departments:</strong> Baby formula and regulated medical goods never receive clearance discounts and are strictly blocked once expired.
            </span>
          </div>
        </div>

        {/* Department Stock Value */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#ECEEF2] p-6 shadow-[0_1px_3px_rgba(16,24,40,0.04)]">
          <div className="flex items-center gap-2 mb-1">
            <Layers className="w-4 h-4 text-[#7C3AED]" />
            <h2 className="text-base font-bold text-[#111827]">Stock by Department</h2>
          </div>
          <p className="text-xs text-[#6B7280] mb-5">
            Current shelf value and active markdown units per aisle.
          </p>

          <div className="space-y-3">
            {departmentBreakdown.map((dept) => (
              <div
                key={dept.name}
                className="p-3.5 rounded-xl bg-[#F7F8FA] border border-[#ECEEF2] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[#111827]">{dept.name}</p>
                  <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                    {dept.totalUnits} units on shelf
                    {dept.discountedUnits > 0 ? ` · ${dept.discountedUnits} on markdown` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold tabular-nums text-[#111827]">
                    ${dept.value.toFixed(2)}
                  </p>
                  {!dept.isDiscountable && (
                    <span className="text-[10px] font-semibold text-[#7C3AED]">No markdowns</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
