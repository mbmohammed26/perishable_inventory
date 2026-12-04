"use client";

import React, { useEffect } from "react";
import { soundEngine } from "@/lib/audio";
import { AlertOctagon, Trash2 } from "lucide-react";

interface ExpiredLockModalProps {
  isOpen: boolean;
  onClose: () => void;
  batchCode?: string;
  productName?: string;
  expiryDate?: string;
}

export function ExpiredLockModal({
  isOpen,
  onClose,
  batchCode,
  productName,
  expiryDate,
}: ExpiredLockModalProps) {
  useEffect(() => {
    if (isOpen) {
      soundEngine.playExpiredAlarm();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const formattedDate = expiryDate
    ? new Date(expiryDate).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Past sell-by date";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-rose-950/70 backdrop-blur-md"
        onClick={onClose}
      />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="expired-lock-title"
        className="relative w-full max-w-md rounded-2xl bg-[#13131A] border border-rose-500/40 p-7 shadow-2xl text-white text-center"
      >
        <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-rose-600 flex items-center justify-center shadow-lg shadow-rose-600/40 ring-8 ring-rose-500/20">
          <AlertOctagon className="h-9 w-9 text-white" />
        </div>

        <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 uppercase tracking-wider mb-3">
          Sale Blocked
        </span>

        <h2 id="expired-lock-title" className="text-xl font-extrabold tracking-tight mb-2">
          STOP — EXPIRED ITEM
        </h2>

        <p className="text-sm text-[#D4D4D8] mb-5 leading-relaxed">
          This item is past its sell-by date and cannot be rung up.
        </p>

        <div className="rounded-xl bg-white/[0.06] border border-white/10 p-4 mb-5 text-left space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-[#A1A1AA]">Product</span>
            <span className="font-semibold text-white">{productName || "Perishable Item"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#A1A1AA]">Lot Number</span>
            <span className="font-mono font-bold text-rose-400">{batchCode || "N/A"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#A1A1AA]">Sell-By Date</span>
            <span className="font-medium text-white">{formattedDate}</span>
          </div>
        </div>

        <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 p-3.5 mb-6 text-left flex gap-2.5 items-start">
          <Trash2 className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
          <p className="text-xs text-rose-100 leading-relaxed">
            <strong className="font-semibold block text-white">What to do now:</strong>
            Set this item aside off the counter and hand it to your floor supervisor for disposal.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full h-12 rounded-xl bg-white hover:bg-[#F3F4F6] text-[#111827] font-bold text-sm transition-colors cursor-pointer"
        >
          Set Aside &amp; Continue
        </button>
      </div>
    </div>
  );
}
