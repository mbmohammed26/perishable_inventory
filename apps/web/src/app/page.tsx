"use client";

import React from "react";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { InventoryCharts } from "@/components/dashboard/InventoryCharts";
import { BatchTable } from "@/components/inventory/BatchTable";
import { ShoppingBag, ArrowRight } from "lucide-react";

export default function OverviewPage() {
  const { batches, salvageReport } = useStore();

  const totalActiveBatches = batches.filter(
    (b) => b.status !== "DISPOSED" && b.currentQuantity > 0
  ).length;

  const expiringSoonCount = salvageReport?.batchesExpiringWithin3DaysCount ?? 0;
  const expiringPct =
    totalActiveBatches > 0 ? (expiringSoonCount / totalActiveBatches) * 100 : 0;

  const salvagedRevenue = salvageReport?.totalSalvagedRevenue ?? 0;
  const spoilageLoss = salvageReport?.totalSpoilageLoss ?? 0;
  const totalAtRiskValue = salvagedRevenue + spoilageLoss;
  const recoveryPct =
    salvageReport?.salvageRatePercentage ??
    (totalAtRiskValue > 0 ? (salvagedRevenue / totalAtRiskValue) * 100 : 100);
  const lossPct = totalAtRiskValue > 0 ? (spoilageLoss / totalAtRiskValue) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">
            Store Overview
          </h1>
          <p className="text-sm text-[#6B7280] mt-0.5">
            See what is expiring soon, how much waste you have prevented, and current shelf prices.
          </p>
        </div>

        <Link
          href="/pos"
          className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2.5 rounded-xl bg-white border border-[#ECEEF2] hover:border-[#7C3AED] text-xs font-semibold text-[#111827] shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-all"
        >
          <ShoppingBag className="w-4 h-4 text-[#7C3AED]" />
          Open Checkout Register
          <ArrowRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
        </Link>
      </div>

      {/* KPI Row: 1 Obsidian Dark Hero + 3 Crisp White Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          variant="hero"
          label="Saved from Waste"
          value={`$${salvagedRevenue.toFixed(2)}`}
          badgeText={`${salvageReport?.totalUnitsSoldAtMarkdown ?? 0} sold`}
          badgeTone="emerald"
          helperText="Markdown sales"
          progressPercent={recoveryPct}
          ringColor="#F59E0B"
          direction="up"
        />

        <KpiCard
          label="Sell-Through Rate"
          value={`${recoveryPct.toFixed(1)}%`}
          badgeText="Recovered"
          badgeTone="emerald"
          helperText="Before expiry"
          progressPercent={recoveryPct}
          ringColor="#8B5CF6"
          direction="up"
        />

        <KpiCard
          label="Expiring in 3 Days"
          value={`${expiringSoonCount}`}
          badgeText={expiringSoonCount > 0 ? "Auto-marked down" : "All clear"}
          badgeTone="amber"
          helperText={`of ${totalActiveBatches} lots`}
          progressPercent={expiringPct}
          ringColor="#F59E0B"
          direction="up"
        />

        <KpiCard
          label="Expired Loss"
          value={`$${spoilageLoss.toFixed(2)}`}
          badgeText="Written off"
          badgeTone="rose"
          helperText="Pulled stock"
          progressPercent={lossPct}
          ringColor="#EF4444"
          direction="down"
        />
      </div>

      {/* Reference-Inspired 65/35 Charts Row */}
      <InventoryCharts batches={batches} />

      {/* Shelf Stock Table */}
      <BatchTable title="Shelf Stock & Sell-By Dates" compact />
    </div>
  );
}
