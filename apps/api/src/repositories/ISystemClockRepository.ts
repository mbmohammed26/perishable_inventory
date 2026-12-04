import { SystemClockEntity } from "../domain/entities/SystemClockEntity";

export interface ISystemClockRepository {
  getClock(): Promise<SystemClockEntity>;
  updateClock(simulatedTime: Date, isSimulated: boolean): Promise<SystemClockEntity>;
}
