"use client";

import React from "react";
import { CheckoutReceipt } from "@/lib/api";
import { CheckCircle2, Printer, X } from "lucide-react";

interface ReceiptModalProps {
  receipt: CheckoutReceipt | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ReceiptModal({ receipt, isOpen, onClose }: ReceiptModalProps) {
  if (!isOpen || !receipt) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-modal-title"
        className="relative w-full max-w-md rounded-2xl bg-white border border-[#ECEEF2] p-6 sm:p-7 shadow-2xl text-[#111827]"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-[#9CA3AF] hover:text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
          aria-label="Close receipt"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center text-center mb-5">
          <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h3 id="receipt-modal-title" className="text-lg font-extrabold tracking-tight">
            Sale Complete
          </h3>
          <p className="text-xs text-[#6B7280] mt-0.5 font-mono">
            Receipt #{receipt.receiptNumber}
          </p>
        </div>

        <div className="divide-y divide-[#F1F2F6] max-h-52 overflow-y-auto border-y border-[#ECEEF2] py-1">
          {receipt.items.map((item, idx) => (
            <div key={idx} className="py-2.5 flex justify-between items-start text-xs gap-3">
              <div>
                <p className="font-semibold text-[#111827]">{item.productName}</p>
                <p className="text-[#6B7280] font-mono mt-0.5">
                  {item.quantity} &times; ${item.unitPrice.toFixed(2)} · Lot {item.batchCode}
                </p>
                {item.discountPaid > 0 && (
                  <span className="text-emerald-700 font-semibold">
                    Saved ${item.discountPaid.toFixed(2)}
                  </span>
                )}
              </div>
              <span className="font-bold tabular-nums text-[#111827]">
                ${item.lineTotal.toFixed(2)}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-4 space-y-1.5 text-xs">
          <div className="flex justify-between text-[#6B7280]">
            <span>Subtotal</span>
            <span className="tabular-nums">${receipt.totalGross.toFixed(2)}</span>
          </div>
          {receipt.totalDiscount > 0 && (
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>Expiry Discounts</span>
              <span className="tabular-nums">-${receipt.totalDiscount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-extrabold pt-2 border-t border-[#ECEEF2]">
            <span>Total Paid</span>
            <span className="tabular-nums">${receipt.totalNet.toFixed(2)}</span>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 h-11 rounded-xl bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#374151] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold cursor-pointer"
          >
            Next Customer
          </button>
        </div>
      </div>
    </div>
  );
}
