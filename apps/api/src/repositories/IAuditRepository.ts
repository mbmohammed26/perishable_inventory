import { AuditAction } from "@prisma/client";

export interface AuditLogItem {
  id: string;
  batchId?: string | null;
  action: AuditAction;
  message: string;
  metadata?: any;
  timestamp: Date;
}

export interface IAuditRepository {
  log(action: AuditAction, message: string, batchId?: string, metadata?: any): Promise<void>;
  getRecentLogs(limit?: number): Promise<AuditLogItem[]>;
}
