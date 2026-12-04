"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  ClockStatus,
  BatchItem,
  ProductItem,
  SalvageReport,
  AuditLogItem,
  fetchClock,
  fetchBatches,
  fetchProducts,
  fetchSalvageReport,
  fetchAuditLogs,
} from "@/lib/api";

export interface ToastMessage {
  id: number;
  text: string;
  tone: "success" | "info" | "error";
}

interface StoreContextValue {
  clock: ClockStatus | null;
  batches: BatchItem[];
  products: ProductItem[];
  salvageReport: SalvageReport | null;
  auditLogs: AuditLogItem[];
  loading: boolean;
  globalSearch: string;
  setGlobalSearch: (val: string) => void;
  inwardModalOpen: boolean;
  setInwardModalOpen: (open: boolean) => void;
  refreshAll: () => Promise<void>;
  notify: (text: string, tone?: "success" | "info" | "error") => void;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [clock, setClock] = useState<ClockStatus | null>(null);
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [salvageReport, setSalvageReport] = useState<SalvageReport | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalSearch, setGlobalSearch] = useState("");
  const [inwardModalOpen, setInwardModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((text: string, tone: "success" | "info" | "error" = "info") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const [clockData, batchData, productData, reportData, logsData] = await Promise.all([
        fetchClock().catch(() => null),
        fetchBatches().catch(() => []),
        fetchProducts().catch(() => []),
        fetchSalvageReport().catch(() => null),
        fetchAuditLogs(50).catch(() => []),
      ]);

      if (clockData) setClock(clockData);
      setBatches(batchData);
      setProducts(productData);
      if (reportData) setSalvageReport(reportData);
      setAuditLogs(logsData);
    } catch (err) {
      console.error("Failed to refresh store data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  return (
    <StoreContext.Provider
      value={{
        clock,
        batches,
        products,
        salvageReport,
        auditLogs,
        loading,
        globalSearch,
        setGlobalSearch,
        inwardModalOpen,
        setInwardModalOpen,
        refreshAll,
        notify,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
