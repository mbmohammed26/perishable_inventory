export class SystemClockEntity {
  constructor(
    public readonly id: number,
    private _simulatedTime: Date,
    private _isSimulated: boolean,
    public readonly updatedAt: Date
  ) {}

  public get simulatedTime(): Date {
    return this._simulatedTime;
  }

  public get isSimulated(): boolean {
    return this._isSimulated;
  }

  /**
   * Returns effective system date (simulated time if simulation is active, otherwise real clock).
   */
  public getEffectiveTime(): Date {
    return this._isSimulated ? new Date(this._simulatedTime) : new Date();
  }

  public advanceDays(days: number): Date {
    const current = this.getEffectiveTime();
    const updated = new Date(current.getTime() + days * 24 * 60 * 60 * 1000);
    this._simulatedTime = updated;
    this._isSimulated = true;
    return updated;
  }

  public setCustomTime(targetDate: Date): void {
    this._simulatedTime = new Date(targetDate);
    this._isSimulated = true;
  }

  public resetToRealTime(): void {
    this._simulatedTime = new Date();
    this._isSimulated = false;
  }
}
