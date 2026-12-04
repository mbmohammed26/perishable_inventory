"use client";

import React, { useState, useEffect } from "react";
import { ProductItem, inwardBatch } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { X, PackagePlus, AlertCircle } from "lucide-react";

interface InwardBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: ProductItem[];
  onBatchCreated: () => void;
}

export function InwardBatchModal({
  isOpen,
  onClose,
  products,
  onBatchCreated,
}: InwardBatchModalProps) {
  const { notify } = useStore();
  const [selectedProductId, setSelectedProductId] = useState("");
  const [batchCode, setBatchCode] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [quantity, setQuantity] = useState(12);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Keep product selection synced once catalog loads
  useEffect(() => {
    if (!selectedProductId && products.length > 0) {
      setSelectedProductId(products[0].id);
    }
  }, [products, selectedProductId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId || !batchCode.trim() || !expiryDate || quantity <= 0) {
      setError("Please fill in all fields before saving.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const isoDate = new Date(`${expiryDate}T23:59:59.000Z`).toISOString();
      await inwardBatch({
        productId: selectedProductId,
        batchCode: batchCode.trim(),
        expiryDate: isoDate,
        quantity: Number(quantity),
      });

      notify(`Added lot ${batchCode.trim()} (${quantity} units) to store stock.`, "success");
      setBatchCode("");
      setExpiryDate("");
      setQuantity(12);
      onBatchCreated();
      onClose();
    } catch (err: any) {
      setError(err.message || "Could not save delivery.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="receive-stock-title"
        className="relative w-full max-w-lg rounded-2xl bg-white border border-[#ECEEF2] p-6 sm:p-7 shadow-2xl text-[#111827]"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-[#9CA3AF] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="h-11 w-11 rounded-xl bg-[#7C3AED]/10 text-[#7C3AED] flex items-center justify-center">
            <PackagePlus className="w-5 h-5" />
          </div>
          <div>
            <h3 id="receive-stock-title" className="text-lg font-bold tracking-tight">
              Receive New Delivery
            </h3>
            <p className="text-xs text-[#6B7280]">
              Log arriving stock with its sell-by date so markdowns run automatically.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1.5">
              Product
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#F7F8FA] border border-[#ECEEF2] text-[#111827] text-sm focus:bg-white focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/15 outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (${Number(p.basePrice).toFixed(2)}) — {p.category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                Lot / Batch Number
              </label>
              <input
                type="text"
                placeholder="e.g. MLK-405"
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#F7F8FA] border border-[#ECEEF2] text-[#111827] text-sm font-mono focus:bg-white focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/15 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                Units Received
              </label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 1)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#F7F8FA] border border-[#ECEEF2] text-[#111827] text-sm font-mono tabular-nums focus:bg-white focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/15 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1.5">
              Sell-By / Expiry Date
            </label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#F7F8FA] border border-[#ECEEF2] text-[#111827] text-sm focus:bg-white focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/15 outline-none"
            />
          </div>

          <div className="pt-3 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-11 px-4 rounded-xl bg-[#F3F4F6] text-[#374151] font-semibold text-sm hover:bg-[#E5E7EB] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 h-11 px-4 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-semibold text-sm shadow-sm shadow-[#7C3AED]/25 transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? "Saving..." : "Add to Stock"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
