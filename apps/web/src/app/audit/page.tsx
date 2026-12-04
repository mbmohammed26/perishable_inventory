"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { ClipboardList, ShieldAlert, Tag, Trash2, PackageCheck } from "lucide-react";

const ACTION_META: Record<string, { label: string; pill: string; icon: React.ReactNode }> = {
  CHECKOUT_LOCK_TRIGGERED: {
    label: "Blocked Expired Scan",
    pill: "bg-rose-100 text-rose-700",
    icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />,
  },
  AUTO_MARKDOWN_APPLIED: {
    label: "Price Markdown",
    pill: "bg-amber-100 text-amber-800",
    icon: <Tag className="w-3.5 h-3.5 text-amber-600" />,
  },
  STOCK_DISPOSED: {
    label: "Written Off",
    pill: "bg-neutral-100 text-neutral-700",
    icon: <Trash2 className="w-3.5 h-3.5 text-neutral-600" />,
  },
  STOCK_DEPLETED: {
    label: "Sold Out",
    pill: "bg-violet-50 text-[#7C3AED]",
    icon: <PackageCheck className="w-3.5 h-3.5 text-[#7C3AED]" />,
  },
};

export default function AuditPage() {
  const { auditLogs, globalSearch } = useStore();
  const [filterAction, setFilterAction] = useState<string>("ALL");

  const filteredLogs = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (filterAction !== "ALL" && log.action !== filterAction) return false;
      if (q) {
        return (
          log.message.toLowerCase().includes(q) ||
          log.action.toLowerCase().includes(q) ||
          (log.batch?.batchCode || "").toLowerCase().includes(q) ||
          (log.batch?.product?.name || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLogs, filterAction, globalSearch]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">
          Store Activity
        </h1>
        <p className="text-sm text-[#6B7280] mt-0.5">
          Every automatic price change, blocked expired scan, and stock write-off is recorded here.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-[#ECEEF2] shadow-[0_1px_3px_rgba(16,24,40,0.04)] overflow-hidden">
        {/* Filter Bar */}
        <div className="p-5 sm:px-6 border-b border-[#ECEEF2] flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F7F8FA] border border-[#ECEEF2]">
            {[
              { id: "ALL", label: `All Activity (${auditLogs.length})` },
              { id: "CHECKOUT_LOCK_TRIGGERED", label: "Blocked Scans" },
              { id: "AUTO_MARKDOWN_APPLIED", label: "Price Markdowns" },
              { id: "STOCK_DISPOSED", label: "Write-Offs" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterAction(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  filterAction === tab.id
                    ? "bg-white text-[#111827] shadow-xs"
                    : "text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Log Rows */}
        {filteredLogs.length === 0 ? (
          <div className="py-14 text-center text-[#9CA3AF]">
            <ClipboardList className="w-9 h-9 mx-auto mb-2 opacity-40" />
            <p className="text-sm font-medium text-[#6B7280]">No activity recorded yet</p>
          </div>
        ) : (
          <div className="divide-y divide-[#F1F2F6]">
            {filteredLogs.map((log) => {
              const meta = ACTION_META[log.action] || {
                label: "Store Update",
                pill: "bg-blue-50 text-blue-700",
                icon: <ClipboardList className="w-3.5 h-3.5 text-blue-600" />,
              };

              return (
                <div
                  key={log.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#FAFAFC] transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 rounded-xl bg-[#F7F8FA] border border-[#ECEEF2] flex items-center justify-center shrink-0 mt-0.5">
                      {meta.icon}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${meta.pill}`}
                        >
                          {meta.label}
                        </span>
                        {log.batch && (
                          <span className="text-xs font-mono text-[#6B7280]">
                            Lot {log.batch.batchCode}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-[#111827] font-medium mt-1">{log.message}</p>
                    </div>
                  </div>

                  <span className="text-xs text-[#9CA3AF] font-mono tabular-nums shrink-0 sm:text-right">
                    {new Date(log.timestamp).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
