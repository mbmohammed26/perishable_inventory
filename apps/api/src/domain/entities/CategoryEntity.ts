export class CategoryEntity {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly strategyType: string = "TIERED_STEP",
    public readonly isDiscountable: boolean = true
  ) {}
}
