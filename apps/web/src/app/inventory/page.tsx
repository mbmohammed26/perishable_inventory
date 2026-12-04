"use client";

import React from "react";
import { useStore } from "@/context/StoreContext";
import { BatchTable } from "@/components/inventory/BatchTable";
import { Plus } from "lucide-react";

export default function InventoryPage() {
  const { setInwardModalOpen } = useStore();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">
            Stock &amp; Expiry
          </h1>
          <p className="text-sm text-[#6B7280] mt-0.5">
            Track every delivery lot, check sell-by dates, and remove expired items from shelves.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setInwardModalOpen(true)}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-4 py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold shadow-sm shadow-[#7C3AED]/25 cursor-pointer transition-all"
        >
          <Plus className="w-4 h-4" />
          Receive New Delivery
        </button>
      </div>

      <BatchTable title="All Store Stock" />
    </div>
  );
}
