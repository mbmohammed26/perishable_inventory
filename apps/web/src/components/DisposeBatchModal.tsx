"use client";

import React, { useState } from "react";
import { BatchItem, disposeBatch } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { Trash2, X, AlertTriangle } from "lucide-react";

interface DisposeBatchModalProps {
  batch: BatchItem | null;
  onClose: () => void;
  onDisposed: () => void;
}

const REASONS = [
  "Past sell-by date — pulled from shelf",
  "Damaged packaging",
  "Spoiled or bruised produce",
  "Quality inspection removal",
];

export function DisposeBatchModal({ batch, onClose, onDisposed }: DisposeBatchModalProps) {
  const { notify } = useStore();
  const [reason, setReason] = useState(REASONS[0]);
  const [submitting, setSubmitting] = useState(false);

  if (!batch) return null;

  const estimatedLoss = batch.currentQuantity * batch.basePrice;

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await disposeBatch(batch.id, reason);
      notify(`Removed ${batch.currentQuantity} units of ${batch.productName} (${batch.batchCode}).`, "success");
      onDisposed();
      onClose();
    } catch (err: any) {
      notify(err.message || "Could not remove stock.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dispose-modal-title"
        className="relative w-full max-w-md rounded-2xl bg-white border border-[#ECEEF2] p-6 shadow-2xl text-[#111827]"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-[#9CA3AF] hover:text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="h-11 w-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h3 id="dispose-modal-title" className="text-base font-bold">
              Remove &amp; Write Off Stock
            </h3>
            <p className="text-xs text-[#6B7280]">
              Takes remaining units off the floor and records the loss.
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#F7F8FA] border border-[#ECEEF2] p-3.5 mb-4 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-[#6B7280]">Product</span>
            <span className="font-semibold text-[#111827]">{batch.productName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6B7280]">Lot Number</span>
            <span className="font-mono font-semibold text-[#111827]">{batch.batchCode}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6B7280]">Units to Remove</span>
            <span className="font-semibold tabular-nums text-[#111827]">
              {batch.currentQuantity} units
            </span>
          </div>
          <div className="flex justify-between pt-1.5 border-t border-[#ECEEF2]">
            <span className="text-[#6B7280]">Recorded Write-Off</span>
            <span className="font-bold tabular-nums text-rose-600">
              ${estimatedLoss.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="mb-5">
          <label className="block text-xs font-semibold text-[#374151] mb-1.5">
            Reason for Removal
          </label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-[#F7F8FA] border border-[#ECEEF2] text-xs text-[#111827] focus:bg-white focus:border-[#7C3AED] outline-none"
          >
            {REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-start gap-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200/70 rounded-xl p-2.5 mb-5">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
          <span>This sets remaining stock for lot {batch.batchCode} to 0 and logs it in Store Activity.</span>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-10 rounded-xl bg-[#F3F4F6] text-[#374151] text-xs font-semibold hover:bg-[#E5E7EB] cursor-pointer"
          >
            Keep on Shelf
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="flex-1 h-10 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {submitting ? "Removing..." : "Confirm Write-Off"}
          </button>
        </div>
      </div>
    </div>
  );
}
