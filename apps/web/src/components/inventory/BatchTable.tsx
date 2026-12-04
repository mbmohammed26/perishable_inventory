"use client";

import React, { useMemo, useState } from "react";
import { BatchItem } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { DisposeBatchModal } from "@/components/DisposeBatchModal";
import { Search, Trash2, Tag, PackageOpen } from "lucide-react";

interface BatchTableProps {
  title?: string;
  compact?: boolean;
}

export function BatchTable({ title = "Shelf Stock & Sell-By Dates", compact = false }: BatchTableProps) {
  const { batches, globalSearch, refreshAll } = useStore();
  const [filterTab, setFilterTab] = useState<"ALL" | "EXPIRING" | "DISCOUNTED" | "EXPIRED">("ALL");
  const [departmentFilter, setDepartmentFilter] = useState<string>("ALL");
  const [localSearch, setLocalSearch] = useState("");
  const [batchToDispose, setBatchToDispose] = useState<BatchItem | null>(null);

  const departments = useMemo(() => {
    const set = new Set<string>();
    batches.forEach((b) => set.add(b.categoryName));
    return Array.from(set).sort();
  }, [batches]);

  const effectiveQuery = (localSearch || globalSearch).trim().toLowerCase();

  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      if (departmentFilter !== "ALL" && b.categoryName !== departmentFilter) {
        return false;
      }

      if (effectiveQuery) {
        const hit =
          b.productName.toLowerCase().includes(effectiveQuery) ||
          b.batchCode.toLowerCase().includes(effectiveQuery) ||
          b.categoryName.toLowerCase().includes(effectiveQuery) ||
          b.barcode.toLowerCase().includes(effectiveQuery);
        if (!hit) return false;
      }

      if (filterTab === "EXPIRING") {
        return b.daysRemaining <= 3 && b.daysRemaining >= 0 && b.status !== "EXPIRED" && b.status !== "DISPOSED";
      }
      if (filterTab === "DISCOUNTED") {
        return b.activeDiscount > 0 && b.status === "DISCOUNTED";
      }
      if (filterTab === "EXPIRED") {
        return b.status === "EXPIRED" || b.daysRemaining < 0;
      }
      return true;
    });
  }, [batches, departmentFilter, effectiveQuery, filterTab]);

  const visibleRows = compact ? filteredBatches.slice(0, 8) : filteredBatches;

  return (
    <div className="rounded-2xl bg-white border border-[#ECEEF2] shadow-[0_1px_3px_rgba(16,24,40,0.04)] overflow-hidden">
      <DisposeBatchModal
        batch={batchToDispose}
        onClose={() => setBatchToDispose(null)}
        onDisposed={refreshAll}
      />

      {/* Header & Controls */}
      <div className="p-5 sm:px-6 border-b border-[#ECEEF2] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-base font-bold text-[#111827]">{title}</h2>
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F7F8FA] border border-[#ECEEF2]">
            {(
              [
                { id: "ALL", label: `All (${batches.length})` },
                { id: "EXPIRING", label: "Expiring Soon" },
                { id: "DISCOUNTED", label: "On Markdown" },
                { id: "EXPIRED", label: "Expired" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  filterTab === tab.id
                    ? "bg-white text-[#111827] shadow-xs"
                    : "text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Inline Search */}
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Filter items or lot #..."
              className="w-full h-9 pl-8.5 pr-3 rounded-xl bg-[#F7F8FA] border border-[#ECEEF2] text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:bg-white focus:border-[#7C3AED]"
            />
          </div>

          {/* Department Dropdown */}
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            aria-label="Filter by department"
            className="h-9 px-3 rounded-xl bg-[#F7F8FA] border border-[#ECEEF2] text-xs font-medium text-[#374151] focus:outline-none focus:border-[#7C3AED] cursor-pointer"
          >
            <option value="ALL">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="bg-[#F8F9FC] border-b border-[#ECEEF2] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
              <th className="py-3 px-6">Item &amp; Lot #</th>
              <th className="py-3 px-4">Department</th>
              <th className="py-3 px-4">Sell-By Date</th>
              <th className="py-3 px-4">Stock Left</th>
              <th className="py-3 px-4">Shelf Price</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-6 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F2F6]">
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-[#9CA3AF]">
                  <PackageOpen className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm font-medium text-[#6B7280]">No matching stock found</p>
                  <p className="text-xs mt-0.5">Try clearing your filter or adding a new delivery.</p>
                </td>
              </tr>
            ) : (
              visibleRows.map((b) => {
                const stockPct = b.initialQuantity > 0
                  ? Math.min(100, Math.round((b.currentQuantity / b.initialQuantity) * 100))
                  : 0;

                let statusPill = "bg-emerald-50 text-emerald-700";
                let statusText = "Fresh";

                if (b.status === "DISPOSED") {
                  statusPill = "bg-neutral-100 text-neutral-500";
                  statusText = "Written Off";
                } else if (b.status === "SOLD_OUT" || b.currentQuantity === 0) {
                  statusPill = "bg-violet-50 text-[#7C3AED]";
                  statusText = "Sold Out";
                } else if (b.health === "EXPIRED" || b.daysRemaining < 0) {
                  statusPill = "bg-rose-100 text-rose-700 font-bold";
                  statusText = "Expired — Pull";
                } else if (b.health === "CRITICAL") {
                  statusPill = "bg-orange-100 text-orange-700";
                  statusText = "Last Day";
                } else if (b.health === "EXPIRING_SOON") {
                  statusPill = "bg-amber-100 text-amber-800";
                  statusText = "Expiring Soon";
                } else if (b.activeDiscount > 0) {
                  statusPill = "bg-violet-50 text-[#7C3AED]";
                  statusText = "On Markdown";
                }

                const daysLabel =
                  b.daysRemaining < 0
                    ? `${Math.abs(b.daysRemaining)}d past date`
                    : b.daysRemaining === 0
                    ? "Expires today"
                    : b.daysRemaining === 1
                    ? "1 day left"
                    : `${b.daysRemaining} days left`;

                return (
                  <tr key={b.id} className="hover:bg-[#FAFAFC] transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="font-semibold text-[#111827]">{b.productName}</div>
                      <div className="text-xs text-[#6B7280] font-mono mt-0.5">
                        Lot {b.batchCode}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="text-xs font-medium text-[#374151]">{b.categoryName}</span>
                      {!b.isDiscountable && (
                        <span className="block text-[10px] font-semibold text-[#7C3AED] mt-0.5">
                          No markdowns
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-semibold tabular-nums ${
                          b.daysRemaining <= 1 ? "text-rose-600" : "text-[#111827]"
                        }`}
                      >
                        {daysLabel}
                      </span>
                      <span className="block text-[11px] text-[#9CA3AF] tabular-nums">
                        {new Date(b.expiryDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="text-xs font-semibold tabular-nums text-[#111827]">
                        {b.currentQuantity}{" "}
                        <span className="font-normal text-[#9CA3AF]">/ {b.initialQuantity}</span>
                      </div>
                      <div className="w-20 h-1.5 rounded-full bg-[#F1F2F6] mt-1.5 overflow-hidden">
                        <div
                          style={{ width: `${stockPct}%` }}
                          className={`h-full rounded-full ${
                            stockPct <= 20 ? "bg-amber-500" : "bg-[#8B5CF6]"
                          }`}
                        />
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold tabular-nums text-[#111827]">
                        ${b.currentPrice.toFixed(2)}
                      </div>
                      {b.activeDiscount > 0 && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 mt-0.5">
                          <Tag className="w-3 h-3" />
                          {Math.round(b.activeDiscount * 100)}% off
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${statusPill}`}
                      >
                        {statusText}
                      </span>
                    </td>

                    <td className="py-3.5 px-6 text-right">
                      {b.status !== "DISPOSED" && b.currentQuantity > 0 ? (
                        <button
                          type="button"
                          onClick={() => setBatchToDispose(b)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#6B7280] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Remove & Write Off"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Remove</span>
                        </button>
                      ) : (
                        <span className="text-xs text-[#D1D5DB]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
