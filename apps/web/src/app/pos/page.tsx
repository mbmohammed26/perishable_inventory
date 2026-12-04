"use client";

import React, { useState, useMemo } from "react";
import { ScanResult, scanCode, submitCheckout, CheckoutReceipt } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { soundEngine } from "@/lib/audio";
import { ExpiredLockModal } from "@/components/ExpiredLockModal";
import { ReceiptModal } from "@/components/ReceiptModal";
import {
  Barcode,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Tag,
  ShieldCheck,
  ArrowRight,
  AlertOctagon,
  Sparkles,
} from "lucide-react";

interface CartItem extends ScanResult {
  cartQuantity: number;
}

export default function PosPage() {
  const { products, batches, refreshAll, notify } = useStore();
  const [barcodeInput, setBarcodeInput] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [busy, setBusy] = useState(false);

  // Expired stop modal state
  const [expiredModalOpen, setExpiredModalOpen] = useState(false);
  const [lockedBatchInfo, setLockedBatchInfo] = useState<{
    batchCode?: string;
    productName?: string;
    expiryDate?: string;
  }>({});

  // Receipt modal state
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [completedReceipt, setCompletedReceipt] = useState<CheckoutReceipt | null>(null);

  // Pair each catalog product with its nearest active shelf batch so quick-pick tiles show real prices
  const quickPickItems = useMemo(() => {
    return products.map((product) => {
      const productBatches = batches
        .filter((b) => b.productId === product.id && b.currentQuantity > 0 && b.status !== "DISPOSED")
        .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());

      const activeBatch = productBatches.find((b) => b.daysRemaining >= 0 && b.status !== "EXPIRED");
      const expiredBatch = productBatches.find((b) => b.daysRemaining < 0 || b.status === "EXPIRED");

      return {
        product,
        activeBatch,
        expiredBatch,
      };
    });
  }, [products, batches]);

  // Any expired batch currently on the floor (for 1-tap demo of checkout block)
  const expiredFloorBatches = useMemo(
    () =>
      batches.filter(
        (b) => (b.status === "EXPIRED" || b.daysRemaining < 0) && b.currentQuantity > 0
      ),
    [batches]
  );

  const handleScan = async (codeToScan: string) => {
    const trimmed = codeToScan.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      const result = await scanCode(trimmed);
      soundEngine.playScanBeep();

      setCart((prev) => {
        const idx = prev.findIndex((item) => item.batchId === result.batchId);
        if (idx > -1) {
          const updated = [...prev];
          const nextQty = updated[idx].cartQuantity + 1;
          if (nextQty > result.availableStock) {
            notify(`Only ${result.availableStock} left in stock for ${result.productName}.`, "error");
            return prev;
          }
          updated[idx] = { ...updated[idx], cartQuantity: nextQty };
          return updated;
        }
        return [...prev, { ...result, cartQuantity: 1 }];
      });

      setBarcodeInput("");
    } catch (err: any) {
      if (err.code === "EXPIRED_PRODUCT_LOCK") {
        setLockedBatchInfo({
          batchCode: err.details?.batchCode || trimmed,
          productName: err.details?.productName || "Expired Item",
          expiryDate: err.details?.expiryDate,
        });
        setExpiredModalOpen(true);
      } else {
        notify(err.message || "Item not found. Check the barcode and try again.", "error");
      }
    } finally {
      setBusy(false);
    }
  };

  const updateQuantity = (batchId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.batchId !== batchId) return item;
          const nextQty = item.cartQuantity + delta;
          if (nextQty > item.availableStock) {
            notify(`Only ${item.availableStock} available in this lot.`, "error");
            return item;
          }
          return nextQty > 0 ? { ...item, cartQuantity: nextQty } : null;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (batchId: string) => {
    setCart((prev) => prev.filter((item) => item.batchId !== batchId));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setBusy(true);
    try {
      const receipt = await submitCheckout(
        cart.map((c) => ({ batchId: c.batchId, quantity: c.cartQuantity }))
      );
      soundEngine.playCheckoutSuccess();
      setCompletedReceipt(receipt);
      setReceiptModalOpen(true);
      setCart([]);
      await refreshAll();
    } catch (err: any) {
      if (err.code === "EXPIRED_PRODUCT_LOCK") {
        setLockedBatchInfo({
          batchCode: err.details?.batchCode,
          productName: err.details?.productName,
          expiryDate: err.details?.expiryDate,
        });
        setExpiredModalOpen(true);
      } else {
        notify(err.message || "Could not complete sale.", "error");
      }
    } finally {
      setBusy(false);
    }
  };

  const totalGross = cart.reduce((acc, item) => acc + item.basePrice * item.cartQuantity, 0);
  const totalNet = cart.reduce((acc, item) => acc + item.currentPrice * item.cartQuantity, 0);
  const totalSavings = totalGross - totalNet;
  const totalItems = cart.reduce((acc, item) => acc + item.cartQuantity, 0);

  return (
    <div className="space-y-6">
      <ExpiredLockModal
        isOpen={expiredModalOpen}
        onClose={() => setExpiredModalOpen(false)}
        batchCode={lockedBatchInfo.batchCode}
        productName={lockedBatchInfo.productName}
        expiryDate={lockedBatchInfo.expiryDate}
      />

      <ReceiptModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        receipt={completedReceipt}
      />

      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">
          Checkout Register
        </h1>
        <p className="text-sm text-[#6B7280] mt-0.5">
          Scan a barcode or tap a product below. Near-expiry discounts apply automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Scanner & Quick-Pick Grocery Shelf */}
        <div className="lg:col-span-7 space-y-5">
          {/* Barcode Input Card */}
          <div className="rounded-2xl bg-white border border-[#ECEEF2] p-5 shadow-[0_1px_3px_rgba(16,24,40,0.04)]">
            <label
              htmlFor="pos-barcode-input"
              className="text-xs font-bold text-[#374151] flex items-center gap-2 mb-3"
            >
              <Barcode className="w-4 h-4 text-[#7C3AED]" />
              Scan Barcode or Enter Lot Number
            </label>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleScan(barcodeInput);
              }}
              className="flex gap-2.5"
            >
              <input
                id="pos-barcode-input"
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="Scan barcode or type code (e.g. 793573189002)..."
                className="flex-1 h-12 px-4 rounded-xl bg-[#F7F8FA] border border-[#ECEEF2] text-sm text-[#111827] placeholder:text-[#9CA3AF] font-mono focus:outline-none focus:bg-white focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/15"
                autoFocus
              />
              <button
                type="submit"
                disabled={busy || !barcodeInput.trim()}
                className="h-12 px-6 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] active:scale-[0.98] text-white text-sm font-semibold shadow-sm shadow-[#7C3AED]/25 transition-all disabled:opacity-40 cursor-pointer"
              >
                Add
              </button>
            </form>
          </div>

          {/* Quick-Pick Grocery Shelf */}
          <div className="rounded-2xl bg-white border border-[#ECEEF2] p-5 shadow-[0_1px_3px_rgba(16,24,40,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-[#111827]">Quick-Pick Items</h2>
              <span className="text-xs text-[#9CA3AF]">Tap any item to ring it up</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {quickPickItems.map(({ product, activeBatch, expiredBatch }) => {
                const isDiscounted = activeBatch && activeBatch.activeDiscount > 0;
                const onlyExpired = !activeBatch && !!expiredBatch;
                const displayPrice = activeBatch
                  ? activeBatch.currentPrice
                  : Number(product.basePrice);

                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      handleScan(onlyExpired && expiredBatch ? expiredBatch.batchCode : product.barcode)
                    }
                    className={`text-left p-4 rounded-xl border transition-all active:scale-[0.99] cursor-pointer flex items-center justify-between gap-3 ${
                      onlyExpired
                        ? "bg-rose-50/60 border-rose-200 hover:bg-rose-50"
                        : "bg-[#F7F8FA] border-[#ECEEF2] hover:bg-white hover:border-[#7C3AED] hover:shadow-xs"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#111827] truncate">
                        {product.name}
                      </p>
                      <p className="text-xs text-[#6B7280] mt-0.5">
                        {product.category.name}
                        {activeBatch ? ` · ${activeBatch.currentQuantity} left` : ""}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      {onlyExpired ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700">
                          <AlertOctagon className="w-3 h-3" />
                          Expired
                        </span>
                      ) : (
                        <>
                          <p className="text-sm font-extrabold tabular-nums text-[#111827]">
                            ${displayPrice.toFixed(2)}
                          </p>
                          {isDiscounted && activeBatch && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 mt-0.5">
                              {Math.round(activeBatch.activeDiscount * 100)}% OFF
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Expired Lot Alert Strip (if expired items exist on shelf) */}
            {expiredFloorBatches.length > 0 && (
              <div className="mt-4 pt-4 border-t border-[#ECEEF2]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-rose-700 flex items-center gap-1.5">
                    <AlertOctagon className="w-3.5 h-3.5" />
                    Expired lots on floor (blocked at checkout):
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {expiredFloorBatches.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => handleScan(b.batchCode)}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[11px] font-semibold text-rose-700 cursor-pointer transition-colors"
                      >
                        Scan {b.productName} ({b.batchCode})
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right 5 Cols: Current Order & Checkout */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-white border border-[#ECEEF2] shadow-[0_1px_3px_rgba(16,24,40,0.04)] sticky top-20 overflow-hidden">
            {/* Order Header */}
            <div className="px-5 py-4 border-b border-[#ECEEF2] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111827] flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-[#7C3AED]" />
                Current Order ({totalItems})
              </h2>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs font-medium text-[#9CA3AF] hover:text-rose-600 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Cart Items */}
            <div className="px-5 py-3 max-h-80 overflow-y-auto">
              {cart.length === 0 ? (
                <div className="py-12 text-center text-[#9CA3AF]">
                  <ShoppingCart className="w-10 h-10 mx-auto mb-2.5 stroke-[1.5] opacity-40" />
                  <p className="text-sm font-semibold text-[#6B7280]">No items scanned yet</p>
                  <p className="text-xs mt-1">
                    Scan a barcode or tap a product on the left to start an order.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#F1F2F6]">
                  {cart.map((item) => (
                    <div key={item.batchId} className="py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-semibold text-[#111827] truncate">
                            {item.productName}
                          </p>
                          {item.activeDiscount > 0 && (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              <Tag className="w-2.5 h-2.5" />
                              {Math.round(item.activeDiscount * 100)}% off
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#9CA3AF] font-mono mt-0.5">
                          Lot {item.batchCode} · {item.daysRemaining}d left
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex items-center rounded-lg bg-[#F7F8FA] border border-[#ECEEF2] p-0.5">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.batchId, -1)}
                            className="p-1.5 rounded-md text-[#6B7280] hover:bg-white hover:text-[#111827] cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-bold tabular-nums">
                            {item.cartQuantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.batchId, 1)}
                            className="p-1.5 rounded-md text-[#6B7280] hover:bg-white hover:text-[#111827] cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="text-right min-w-[60px]">
                          <p className="text-sm font-bold tabular-nums text-[#111827]">
                            ${(item.currentPrice * item.cartQuantity).toFixed(2)}
                          </p>
                          {item.activeDiscount > 0 && (
                            <p className="text-[11px] tabular-nums text-[#9CA3AF] line-through">
                              ${(item.basePrice * item.cartQuantity).toFixed(2)}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.batchId)}
                          className="p-1 text-[#9CA3AF] hover:text-rose-600 cursor-pointer"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Totals & Pay Action */}
            <div className="p-5 bg-[#FAFAFC] border-t border-[#ECEEF2] space-y-3">
              <div className="flex justify-between text-xs text-[#6B7280]">
                <span>Subtotal</span>
                <span className="font-semibold tabular-nums text-[#111827]">
                  ${totalGross.toFixed(2)}
                </span>
              </div>

              {totalSavings > 0 && (
                <div className="flex justify-between items-center px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-800 text-xs">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    Expiry Discount Applied
                  </span>
                  <span className="font-bold tabular-nums">-${totalSavings.toFixed(2)}</span>
                </div>
              )}

              <div className="pt-2 border-t border-[#ECEEF2] flex justify-between items-baseline">
                <span className="text-sm font-bold text-[#111827]">Total Due</span>
                <span className="text-2xl font-extrabold tracking-tight tabular-nums text-[#111827]">
                  ${totalNet.toFixed(2)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                disabled={busy || cart.length === 0}
                className="w-full h-12 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] active:scale-[0.99] text-white font-semibold text-sm shadow-md shadow-[#7C3AED]/20 flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
              >
                <span>Complete Sale</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#9CA3AF]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                Expired items are automatically blocked
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
