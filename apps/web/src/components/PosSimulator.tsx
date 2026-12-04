"use client";

import React, { useState } from "react";
import { ScanResult, scanCode, submitCheckout, CheckoutReceipt } from "@/lib/api";
import { soundEngine } from "@/lib/audio";
import { ExpiredLockModal } from "./ExpiredLockModal";
import { ReceiptModal } from "./ReceiptModal";
import {
  Barcode,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Tag,
  CreditCard,
} from "lucide-react";

interface CartItem extends ScanResult {
  cartQuantity: number;
}

export function PosSimulator({ onInventoryChanged }: { onInventoryChanged: () => void }) {
  const [barcodeInput, setBarcodeInput] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorToast, setErrorToast] = useState<string | null>(null);

  // Expired lock modal state
  const [expiredModalOpen, setExpiredModalOpen] = useState(false);
  const [lockedBatchInfo, setLockedBatchInfo] = useState<{
    batchCode?: string;
    productName?: string;
    expiryDate?: string;
  }>({});

  // Receipt modal state
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [completedReceipt, setCompletedReceipt] = useState<CheckoutReceipt | null>(null);

  const showError = (msg: string) => {
    setErrorToast(msg);
    setTimeout(() => setErrorToast(null), 4000);
  };

  const handleScan = async (codeToScan: string) => {
    if (!codeToScan.trim()) return;
    setLoading(true);
    try {
      const result = await scanCode(codeToScan.trim());
      soundEngine.playScanBeep();

      // Add to cart or increment quantity
      setCart((prev) => {
        const existingIndex = prev.findIndex((item) => item.batchId === result.batchId);
        if (existingIndex > -1) {
          const updated = [...prev];
          const newQty = updated[existingIndex].cartQuantity + 1;
          if (newQty > result.availableStock) {
            showError(`Cannot add more than available stock (${result.availableStock} units).`);
            return prev;
          }
          updated[existingIndex].cartQuantity = newQty;
          return updated;
        } else {
          return [...prev, { ...result, cartQuantity: 1 }];
        }
      });

      setBarcodeInput("");
    } catch (err: any) {
      if (err.code === "EXPIRED_PRODUCT_LOCK") {
        setLockedBatchInfo({
          batchCode: err.details?.batchCode || codeToScan,
          productName: err.details?.productName || "Perishable Product",
          expiryDate: err.details?.expiryDate,
        });
        setExpiredModalOpen(true);
      } else {
        showError(err.message || "Failed to scan code.");
      }
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = (batchId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.batchId === batchId) {
            const newQty = item.cartQuantity + delta;
            if (newQty > item.availableStock) {
              showError(`Maximum available stock reached (${item.availableStock}).`);
              return item;
            }
            return newQty > 0 ? { ...item, cartQuantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (batchId: string) => {
    setCart((prev) => prev.filter((i) => i.batchId !== batchId));
  };

  const clearCart = () => setCart([]);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setLoading(true);
    try {
      const itemsPayload = cart.map((c) => ({
        batchId: c.batchId,
        quantity: c.cartQuantity,
      }));

      const receipt = await submitCheckout(itemsPayload);
      soundEngine.playCheckoutSuccess();
      setCompletedReceipt(receipt);
      setReceiptModalOpen(true);
      setCart([]);
      onInventoryChanged();
    } catch (err: any) {
      if (err.code === "EXPIRED_PRODUCT_LOCK") {
        setLockedBatchInfo({
          batchCode: err.details?.batchCode,
          productName: err.details?.productName,
          expiryDate: err.details?.expiryDate,
        });
        setExpiredModalOpen(true);
      } else {
        showError(err.message || "Checkout failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Calculations
  const totalGross = cart.reduce((acc, item) => acc + item.basePrice * item.cartQuantity, 0);
  const totalNet = cart.reduce((acc, item) => acc + item.currentPrice * item.cartQuantity, 0);
  const totalSavings = totalGross - totalNet;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Expired Product Lock Modal */}
      <ExpiredLockModal
        isOpen={expiredModalOpen}
        onClose={() => setExpiredModalOpen(false)}
        batchCode={lockedBatchInfo.batchCode}
        productName={lockedBatchInfo.productName}
        expiryDate={lockedBatchInfo.expiryDate}
      />

      {/* Checkout Receipt Modal */}
      <ReceiptModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        receipt={completedReceipt}
      />

      {/* Error Toast */}
      {errorToast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-red-600 text-white font-medium text-sm shadow-2xl flex items-center gap-2 animate-in slide-in-from-bottom-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {errorToast}
        </div>
      )}

      {/* Header & Subtitle */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
          Point of Sale Terminal
        </h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
          Automated FEFO barcode scanning, real-time tiered markdowns, and instant expiry lockdown.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Barcode Scanner & Quick-Scan Shelf */}
        <div className="lg:col-span-7 space-y-6">
          {/* Scanner Card */}
          <div className="rounded-3xl bg-white/70 dark:bg-neutral-900/70 border border-black/5 dark:border-white/10 p-6 shadow-sm backdrop-blur-2xl">
            <h2 className="text-base font-semibold mb-3 flex items-center gap-2 text-neutral-900 dark:text-white">
              <Barcode className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
              Scan Barcode or Batch Code
            </h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleScan(barcodeInput);
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Scan or type barcode (e.g. 793573189001, STR-201)..."
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  className="w-full py-3.5 pl-4 pr-10 rounded-2xl bg-neutral-100 dark:bg-neutral-800 border-none text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-400 dark:focus:ring-neutral-600 font-mono"
                  autoFocus
                />
              </div>
              <button
                type="submit"
                disabled={loading || !barcodeInput.trim()}
                className="py-3.5 px-6 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-sm font-semibold hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
              >
                Scan
              </button>
            </form>

            {/* Quick Demo Scan Shortcuts */}
            <div className="mt-5 pt-4 border-t border-neutral-100 dark:border-neutral-800">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-2.5">
                Quick-Scan Demonstration Items:
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleScan("793573189001")}
                  className="text-xs py-2 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-medium transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  🍞 Sourdough Bread <span className="text-[10px] text-amber-500 font-mono">(FEFO)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleScan("793573189002")}
                  className="text-xs py-2 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-medium transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  🥛 Whole Milk 1L <span className="text-[10px] text-emerald-500 font-mono">(-20% / -50%)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleScan("STR-201")}
                  className="text-xs py-2 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 font-medium transition-colors cursor-pointer flex items-center gap-1.5 border border-red-500/20"
                >
                  🍓 Strawberries <span className="text-[10px] font-bold text-red-500 uppercase">(Expired Test 🛑)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleScan("793573189004")}
                  className="text-xs py-2 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-medium transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  🍼 Baby Formula <span className="text-[10px] text-blue-500 font-mono">(Exempt Tier)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Cart Table View */}
          <div className="rounded-3xl bg-white/70 dark:bg-neutral-900/70 border border-black/5 dark:border-white/10 p-6 shadow-sm backdrop-blur-2xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-base font-semibold flex items-center gap-2 text-neutral-900 dark:text-white">
                <ShoppingCart className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                Active Cart ({cart.reduce((a, b) => a + b.cartQuantity, 0)} items)
              </h2>
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-neutral-400 hover:text-red-500 transition-colors cursor-pointer"
                >
                  Clear Cart
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center text-neutral-400">
                <ShoppingCart className="w-12 h-12 stroke-1 mb-2 opacity-50" />
                <p className="text-sm font-medium">Cart is currently empty.</p>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Scan a barcode above or click a demo item to begin.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {cart.map((item) => (
                  <div key={item.batchId} className="py-4 flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                          {item.productName}
                        </h4>
                        {item.activeDiscount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                            <Tag className="w-2.5 h-2.5" />
                            {Math.round(item.activeDiscount * 100)}% Off
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-500">
                            Regular
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-neutral-500">
                        <span className="font-mono">Batch: {item.batchCode}</span>
                        <span>&bull;</span>
                        <span>{item.daysRemaining}d to expiry</span>
                      </div>
                    </div>

                    {/* Price and Stepper */}
                    <div className="flex items-center gap-5">
                      <div className="flex items-center rounded-xl bg-neutral-100 dark:bg-neutral-800 p-1">
                        <button
                          onClick={() => updateQuantity(item.batchId, -1)}
                          className="p-1 rounded-lg hover:bg-white dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-xs font-semibold font-mono">{item.cartQuantity}</span>
                        <button
                          onClick={() => updateQuantity(item.batchId, 1)}
                          className="p-1 rounded-lg hover:bg-white dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right min-w-[70px]">
                        <p className="text-sm font-bold text-neutral-900 dark:text-white">
                          ${(item.currentPrice * item.cartQuantity).toFixed(2)}
                        </p>
                        {item.activeDiscount > 0 && (
                          <p className="text-xs text-neutral-400 line-through">
                            ${(item.basePrice * item.cartQuantity).toFixed(2)}
                          </p>
                        )}
                      </div>

                      <button
                        onClick={() => removeFromCart(item.batchId)}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-red-500 transition-colors cursor-pointer"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Checkout Summary Box */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl bg-white/80 dark:bg-neutral-900/80 border border-black/5 dark:border-white/10 p-6 shadow-xl backdrop-blur-3xl sticky top-24">
            <h3 className="text-base font-semibold mb-4 text-neutral-900 dark:text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
              Order Summary
            </h3>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-neutral-500 dark:text-neutral-400">
                <span>Subtotal (Base Price)</span>
                <span className="font-medium text-neutral-900 dark:text-neutral-100">${totalGross.toFixed(2)}</span>
              </div>

              {totalSavings > 0 && (
                <div className="flex justify-between items-center p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                  <span className="flex items-center gap-1.5 font-medium text-xs">
                    <Sparkles className="w-4 h-4" /> Dynamic Perishable Savings
                  </span>
                  <span className="font-bold text-sm">-${totalSavings.toFixed(2)}</span>
                </div>
              )}

              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex justify-between items-baseline">
                <div>
                  <span className="text-base font-bold text-neutral-900 dark:text-white block">Total Due</span>
                  <span className="text-xs text-neutral-400">Including local sales tax</span>
                </div>
                <span className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
                  ${totalNet.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Apple Pay / Checkout Action */}
            <button
              onClick={handleCheckout}
              disabled={loading || cart.length === 0}
              className="mt-6 w-full py-4 px-6 rounded-2xl bg-black dark:bg-white text-white dark:text-black font-semibold text-base hover:opacity-90 active:scale-[0.98] transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
              <span>Complete Transaction</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-neutral-400 text-center">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Checked against serializable expiry validation lock</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
