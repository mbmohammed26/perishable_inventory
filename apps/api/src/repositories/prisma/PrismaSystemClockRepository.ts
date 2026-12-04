import { PrismaClient } from "@prisma/client";
import { ISystemClockRepository } from "../ISystemClockRepository";
import { SystemClockEntity } from "../../domain/entities/SystemClockEntity";

export class PrismaSystemClockRepository implements ISystemClockRepository {
  constructor(private prisma: PrismaClient) {}

  private toDomain(record: any): SystemClockEntity {
    return new SystemClockEntity(
      record.id,
      record.simulatedTime,
      record.isSimulated,
      record.updatedAt
    );
  }

  public async getClock(): Promise<SystemClockEntity> {
    let clock = await this.prisma.systemClock.findUnique({ where: { id: 1 } });
    if (!clock) {
      clock = await this.prisma.systemClock.create({
        data: {
          id: 1,
          simulatedTime: new Date(),
          isSimulated: false,
        },
      });
    }
    return this.toDomain(clock);
  }

  public async updateClock(simulatedTime: Date, isSimulated: boolean): Promise<SystemClockEntity> {
    const clock = await this.prisma.systemClock.upsert({
      where: { id: 1 },
      update: {
        simulatedTime,
        isSimulated,
      },
      create: {
        id: 1,
        simulatedTime,
        isSimulated,
      },
    });
    return this.toDomain(clock);
  }
}
