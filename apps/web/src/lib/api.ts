function normalizeApiBase(raw?: string): string {
  const val = (raw || "http://localhost:4000").trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(val)) {
    return `https://${val}`;
  }
  return val;
}

const API_BASE = normalizeApiBase(process.env.NEXT_PUBLIC_API_URL);

export interface ClockStatus {
  effectiveDate: string;
  isSimulated: boolean;
  simulatedTime: string;
  realServerTime: string;
}

export interface ScanResult {
  productId: string;
  productName: string;
  sku: string;
  barcode: string;
  batchId: string;
  batchCode: string;
  expiryDate: string;
  daysRemaining: number;
  basePrice: number;
  currentPrice: number;
  activeDiscount: number;
  discountSavedPerUnit: number;
  tierLabel: string;
  availableStock: number;
}

export interface CheckoutReceipt {
  transactionId: string;
  receiptNumber: string;
  timestamp: string;
  totalGross: number;
  totalDiscount: number;
  totalNet: number;
  items: Array<{
    productName: string;
    batchCode: string;
    quantity: number;
    unitPrice: number;
    discountPaid: number;
    lineTotal: number;
  }>;
}

export interface BatchItem {
  id: string;
  batchCode: string;
  productId: string;
  productName: string;
  sku: string;
  barcode: string;
  categoryName: string;
  isDiscountable: boolean;
  expiryDate: string;
  daysRemaining: number;
  initialQuantity: number;
  currentQuantity: number;
  basePrice: number;
  currentPrice: number;
  activeDiscount: number;
  status: "ACTIVE" | "DISCOUNTED" | "EXPIRED" | "DISPOSED" | "SOLD_OUT";
  health: "EXPIRED" | "CRITICAL" | "EXPIRING_SOON" | "ATTENTION" | "FRESH";
  totalBatchValue: number;
}

export interface ProductItem {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  description?: string;
  basePrice: number;
  categoryId: string;
  category: {
    id: string;
    name: string;
    isDiscountable: boolean;
  };
}

export interface SalvageReport {
  totalGrossRevenue: number;
  totalSalvagedRevenue: number;
  totalNetRevenue: number;
  totalSpoilageLoss: number;
  salvageRatePercentage: number;
  totalUnitsSoldAtMarkdown: number;
  totalTransactionsCount: number;
  batchesExpiringWithin3DaysCount: number;
}

export interface AuditLogItem {
  id: string;
  batchId?: string;
  action: string;
  message: string;
  metadata?: any;
  timestamp: string;
  batch?: {
    batchCode: string;
    product: {
      name: string;
    };
  };
}

export async function fetchClock(): Promise<ClockStatus> {
  const res = await fetch(`${API_BASE}/api/simulation/clock`, { cache: "no-store" });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "Failed to fetch simulation clock");
  return json.data;
}

export async function advanceClock(days: number): Promise<{ clock: ClockStatus; recalculation: any }> {
  const res = await fetch(`${API_BASE}/api/simulation/advance`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ days }),
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "Failed to advance clock");
  return json.data;
}

export async function setClockDate(date: string): Promise<{ clock: ClockStatus; recalculation: any }> {
  const res = await fetch(`${API_BASE}/api/simulation/set-date`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date }),
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "Failed to set clock date");
  return json.data;
}

export async function resetClock(): Promise<{ clock: ClockStatus; recalculation: any }> {
  const res = await fetch(`${API_BASE}/api/simulation/reset`, {
    method: "POST",
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "Failed to reset clock");
  return json.data;
}

export async function scanCode(code: string): Promise<ScanResult> {
  const res = await fetch(`${API_BASE}/api/pos/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    const error: any = new Error(json.message || "Failed to scan item");
    error.code = json.code;
    error.details = json.details;
    throw error;
  }
  return json.data;
}

export async function submitCheckout(
  items: Array<{ batchId: string; quantity: number }>
): Promise<CheckoutReceipt> {
  const res = await fetch(`${API_BASE}/api/pos/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    const error: any = new Error(json.message || "Checkout failed");
    error.code = json.code;
    error.details = json.details;
    throw error;
  }
  return json.data;
}

export async function fetchBatches(): Promise<BatchItem[]> {
  const res = await fetch(`${API_BASE}/api/inventory/batches`, { cache: "no-store" });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "Failed to fetch inventory batches");
  return json.data;
}

export async function fetchProducts(): Promise<ProductItem[]> {
  const res = await fetch(`${API_BASE}/api/inventory/products`, { cache: "no-store" });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "Failed to fetch products");
  return json.data;
}

export async function inwardBatch(data: {
  productId: string;
  batchCode: string;
  expiryDate: string;
  quantity: number;
}): Promise<BatchItem> {
  const res = await fetch(`${API_BASE}/api/inventory/inward`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok || !json.success) throw new Error(json.error || "Failed to inward batch");
  return json.data;
}

export async function disposeBatch(id: string, reason?: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/inventory/batches/${id}/dispose`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  });
  const json = await res.json();
  if (!res.ok || !json.success) throw new Error(json.error || "Failed to dispose batch");
}

export async function fetchSalvageReport(): Promise<SalvageReport> {
  const res = await fetch(`${API_BASE}/api/analytics/salvage-report`, { cache: "no-store" });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "Failed to fetch salvage report");
  return json.data;
}

export async function fetchAuditLogs(limit: number = 25): Promise<AuditLogItem[]> {
  const res = await fetch(`${API_BASE}/api/analytics/audit-logs?limit=${limit}`, { cache: "no-store" });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "Failed to fetch audit logs");
  return json.data;
}
