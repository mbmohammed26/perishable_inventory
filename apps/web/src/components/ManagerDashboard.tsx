"use client";

import React, { useState } from "react";
import { BatchItem, ProductItem, SalvageReport, AuditLogItem, disposeBatch } from "@/lib/api";
import { InwardBatchModal } from "./InwardBatchModal";
import {
  TrendingUp,
  ShieldAlert,
  Clock,
  Package,
  Plus,
  Trash2,
  Search,
  Filter,
  CheckCircle,
  AlertTriangle,
  FileText,
  DollarSign,
  Layers,
} from "lucide-react";

interface ManagerDashboardProps {
  batches: BatchItem[];
  products: ProductItem[];
  salvageReport: SalvageReport | null;
  auditLogs: AuditLogItem[];
  onRefresh: () => void;
}

export function ManagerDashboard({
  batches,
  products,
  salvageReport,
  auditLogs,
  onRefresh,
}: ManagerDashboardProps) {
  const [filterTab, setFilterTab] = useState<"ALL" | "EXPIRING" | "DISCOUNTED" | "EXPIRED">("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [inwardModalOpen, setInwardModalOpen] = useState(false);
  const [disposingId, setDisposingId] = useState<string | null>(null);

  const handleDispose = async (batchId: string) => {
    if (!confirm("Are you sure you want to write off and safely dispose this batch?")) return;
    setDisposingId(batchId);
    try {
      await disposeBatch(batchId, "Manual floor clearance / spoilage write-off");
      onRefresh();
    } catch (err: any) {
      alert(`Disposal failed: ${err.message}`);
    } finally {
      setDisposingId(null);
    }
  };

  const filteredBatches = batches.filter((b) => {
    const matchesSearch =
      b.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.batchCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.categoryName.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    if (filterTab === "EXPIRING") return b.daysRemaining <= 3 && b.status !== "EXPIRED" && b.status !== "DISPOSED";
    if (filterTab === "DISCOUNTED") return b.activeDiscount > 0 && b.status === "DISCOUNTED";
    if (filterTab === "EXPIRED") return b.status === "EXPIRED" || b.daysRemaining <= 0;
    return true;
  });

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Inward Modal */}
      <InwardBatchModal
        isOpen={inwardModalOpen}
        onClose={() => setInwardModalOpen(false)}
        products={products}
        onBatchCreated={onRefresh}
      />

      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
            Inventory & Salvage Intelligence
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Real-time perishable lifecycle tracking, revenue salvage analytics, and compliance audit trail.
          </p>
        </div>
        <button
          onClick={() => setInwardModalOpen(true)}
          className="py-3 px-5 rounded-2xl bg-black dark:bg-white text-white dark:text-black font-semibold text-sm hover:opacity-90 active:scale-95 transition-all shadow-md flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Receive Batch
        </button>
      </div>

      {/* Executive Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Metric 1: Salvaged Revenue */}
        <div className="rounded-3xl bg-white/70 dark:bg-neutral-900/70 border border-black/5 dark:border-white/10 p-6 shadow-sm backdrop-blur-2xl">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Salvaged Revenue
            </span>
            <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
              ${(salvageReport?.totalSalvagedRevenue || 0).toFixed(2)}
            </span>
            <span className="block text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-1">
              Recovered from aging inventory
            </span>
          </div>
        </div>

        {/* Metric 2: Salvage Efficiency */}
        <div className="rounded-3xl bg-white/70 dark:bg-neutral-900/70 border border-black/5 dark:border-white/10 p-6 shadow-sm backdrop-blur-2xl">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Recovery Efficiency
            </span>
            <div className="h-9 w-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
              {(salvageReport?.salvageRatePercentage || 100).toFixed(1)}%
            </span>
            <span className="block text-xs text-neutral-500 mt-1">
              At-risk stock sold vs spoiled
            </span>
          </div>
        </div>

        {/* Metric 3: Expiring Soon Alert */}
        <div className="rounded-3xl bg-white/70 dark:bg-neutral-900/70 border border-black/5 dark:border-white/10 p-6 shadow-sm backdrop-blur-2xl">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Expiring &le; 3 Days
            </span>
            <div className="h-9 w-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-extrabold tracking-tight text-amber-600 dark:text-amber-400">
              {salvageReport?.batchesExpiringWithin3DaysCount || 0}
            </span>
            <span className="block text-xs text-neutral-500 mt-1">
              Currently on automated markdowns
            </span>
          </div>
        </div>

        {/* Metric 4: Spoilage Losses */}
        <div className="rounded-3xl bg-white/70 dark:bg-neutral-900/70 border border-black/5 dark:border-white/10 p-6 shadow-sm backdrop-blur-2xl">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Write-Off Loss
            </span>
            <div className="h-9 w-9 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-extrabold tracking-tight text-red-600 dark:text-red-400">
              ${(salvageReport?.totalSpoilageLoss || 0).toFixed(2)}
            </span>
            <span className="block text-xs text-neutral-500 mt-1">
              Expired or disposed stock
            </span>
          </div>
        </div>
      </div>

      {/* Batch Health Matrix Section */}
      <div className="rounded-3xl bg-white/70 dark:bg-neutral-900/70 border border-black/5 dark:border-white/10 p-6 shadow-sm backdrop-blur-2xl">
        {/* Table Controls */}
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 mb-6">
          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-neutral-100 dark:bg-neutral-800 self-start">
            <button
              onClick={() => setFilterTab("ALL")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                filterTab === "ALL"
                  ? "bg-white dark:bg-neutral-900 shadow-sm text-neutral-900 dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              }`}
            >
              All Batches ({batches.length})
            </button>
            <button
              onClick={() => setFilterTab("EXPIRING")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                filterTab === "EXPIRING"
                  ? "bg-white dark:bg-neutral-900 shadow-sm text-neutral-900 dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              }`}
            >
              Expiring Soon
            </button>
            <button
              onClick={() => setFilterTab("DISCOUNTED")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                filterTab === "DISCOUNTED"
                  ? "bg-white dark:bg-neutral-900 shadow-sm text-neutral-900 dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              }`}
            >
              Marked Down
            </button>
            <button
              onClick={() => setFilterTab("EXPIRED")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                filterTab === "EXPIRED"
                  ? "bg-white dark:bg-neutral-900 shadow-sm text-neutral-900 dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              }`}
            >
              Expired / Locked
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              placeholder="Search product, batch, category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full py-2 pl-9 pr-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 border-none text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-400"
            />
          </div>
        </div>

        {/* Batches Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 dark:border-neutral-800 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                <th className="py-3 px-3">Product & Batch</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Days Remaining</th>
                <th className="py-3 px-3">Stock Units</th>
                <th className="py-3 px-3">Active Price</th>
                <th className="py-3 px-3">Health Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {filteredBatches.map((b) => {
                let badgeClass = "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300";
                let badgeLabel: string = b.health;

                if (b.health === "FRESH") {
                  badgeClass = "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20";
                } else if (b.health === "ATTENTION") {
                  badgeClass = "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border border-yellow-500/20";
                } else if (b.health === "EXPIRING_SOON") {
                  badgeClass = "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20";
                } else if (b.health === "CRITICAL") {
                  badgeClass = "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20";
                } else if (b.health === "EXPIRED") {
                  badgeClass = "bg-red-600 text-white font-bold animate-pulse";
                  badgeLabel = "EXPIRED (LOCKED)";
                }

                return (
                  <tr key={b.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition-colors">
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-neutral-900 dark:text-white">{b.productName}</div>
                      <div className="text-xs text-neutral-400 font-mono">
                        Batch: <span className="font-bold text-neutral-600 dark:text-neutral-300">{b.batchCode}</span> &bull; SKU: {b.sku}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="text-xs text-neutral-600 dark:text-neutral-300 font-medium">
                        {b.categoryName}
                      </span>
                      {!b.isDiscountable && (
                        <span className="block text-[10px] text-blue-500 font-medium uppercase tracking-wider">
                          Exempt (No Markdown)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className={`font-mono text-xs font-semibold ${b.daysRemaining <= 1 ? "text-red-500" : "text-neutral-700 dark:text-neutral-300"}`}>
                        {b.daysRemaining < 0 ? `${Math.abs(b.daysRemaining)}d past expiry` : `${b.daysRemaining} days left`}
                      </span>
                      <span className="block text-[11px] text-neutral-400">
                        {new Date(b.expiryDate).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-mono font-medium">
                      {b.currentQuantity} <span className="text-xs text-neutral-400">/ {b.initialQuantity}</span>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-bold text-neutral-900 dark:text-white font-mono">
                        ${b.currentPrice.toFixed(2)}
                      </div>
                      {b.activeDiscount > 0 && (
                        <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                          -{Math.round(b.activeDiscount * 100)}% (${(b.basePrice - b.currentPrice).toFixed(2)} saved)
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium tracking-wide ${badgeClass}`}>
                        {badgeLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      {b.status !== "DISPOSED" && b.currentQuantity > 0 && (
                        <button
                          onClick={() => handleDispose(b.id)}
                          disabled={disposingId === b.id}
                          className="p-1.5 rounded-xl hover:bg-red-500/10 text-neutral-400 hover:text-red-500 transition-colors cursor-pointer"
                          title="Dispose & Write Off"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Trail Drawer / Table */}
      <div className="rounded-3xl bg-white/70 dark:bg-neutral-900/70 border border-black/5 dark:border-white/10 p-6 shadow-sm backdrop-blur-2xl">
        <h3 className="text-base font-semibold mb-4 text-neutral-900 dark:text-white flex items-center gap-2">
          <FileText className="w-5 h-5 text-neutral-500" />
          Regulatory & Algorithmic Audit Trail (Last {auditLogs.length} Events)
        </h3>
        <div className="space-y-3 max-h-72 overflow-y-auto pr-2 divide-y divide-neutral-100 dark:divide-neutral-800">
          {auditLogs.map((log) => (
            <div key={log.id} className="pt-3 first:pt-0 flex items-start justify-between text-xs gap-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`font-semibold px-2 py-0.5 rounded-md text-[10px] uppercase tracking-wider ${
                      log.action === "CHECKOUT_LOCK_TRIGGERED"
                        ? "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20"
                        : log.action === "AUTO_MARKDOWN_APPLIED"
                        ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                        : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                    }`}
                  >
                    {log.action}
                  </span>
                  <span className="text-neutral-400 font-mono text-[11px]">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-neutral-700 dark:text-neutral-300 font-medium">{log.message}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
