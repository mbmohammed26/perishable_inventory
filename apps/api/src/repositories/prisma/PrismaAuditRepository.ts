import { PrismaClient, AuditAction } from "@prisma/client";
import { IAuditRepository, AuditLogItem } from "../IAuditRepository";

export class PrismaAuditRepository implements IAuditRepository {
  constructor(private prisma: PrismaClient) {}

  public async log(
    action: AuditAction,
    message: string,
    batchId?: string,
    metadata?: any
  ): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        action,
        message,
        batchId: batchId || null,
        metadata: metadata ? metadata : undefined,
      },
    });
  }

  public async getRecentLogs(limit: number = 50): Promise<AuditLogItem[]> {
    const logs = await this.prisma.auditLog.findMany({
      orderBy: { timestamp: "desc" },
      take: limit,
      include: {
        batch: {
          include: { product: true },
        },
      },
    });

    return logs.map((log) => ({
      id: log.id,
      batchId: log.batchId,
      action: log.action,
      message: log.message,
      metadata: log.metadata,
      timestamp: log.timestamp,
    }));
  }
}
