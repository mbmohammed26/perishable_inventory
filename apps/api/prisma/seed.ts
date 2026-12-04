import { PrismaClient, BatchStatus, AuditAction } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting Perishable Inventory Engine database seeding...");

  // 1. Clean existing records
  await prisma.auditLog.deleteMany();
  await prisma.transactionItem.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.batch.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.systemClock.deleteMany();

  // 2. Initialize System Clock (Default: Today, relative dates so demo always stays fresh)
  const now = new Date();
  const addDaysEndOfDay = (days: number): Date => {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() + days);
    d.setUTCHours(23, 59, 59, 0);
    return d;
  };
  await prisma.systemClock.create({
    data: {
      id: 1,
      simulatedTime: now,
      isSimulated: false,
    },
  });

  // 3. Create Categories
  const bakery = await prisma.category.create({
    data: {
      name: "Bakery",
      strategyType: "TIERED_STEP",
      isDiscountable: true,
    },
  });

  const dairy = await prisma.category.create({
    data: {
      name: "Dairy & Eggs",
      strategyType: "TIERED_STEP",
      isDiscountable: true,
    },
  });

  const produce = await prisma.category.create({
    data: {
      name: "Fresh Produce",
      strategyType: "TIERED_STEP",
      isDiscountable: true,
    },
  });

  const infantNutrition = await prisma.category.create({
    data: {
      name: "Infant Nutrition",
      strategyType: "NONE",
      isDiscountable: false, // Regulatory compliance: strictly non-discountable
    },
  });

  // 4. Products & Batches
  // Product 1: Artisan Sourdough
  const bread = await prisma.product.create({
    data: {
      sku: "BAK-SDR-01",
      barcode: "793573189001",
      name: "Artisan Sourdough Loaf",
      description: "Naturally leavened sourdough bread baked fresh daily",
      basePrice: 6.0,
      categoryId: bakery.id,
      batches: {
        create: [
          {
            batchCode: "BRD-001",
            expiryDate: addDaysEndOfDay(1), // Expires in 1 day
            initialQuantity: 15,
            currentQuantity: 8,
            currentPrice: 3.0,
            activeDiscount: 0.5, // 50% off
            status: BatchStatus.DISCOUNTED,
          },
          {
            batchCode: "BRD-002",
            expiryDate: addDaysEndOfDay(0), // Expires today
            initialQuantity: 10,
            currentQuantity: 4,
            currentPrice: 1.2,
            activeDiscount: 0.8, // 80% fire-sale
            status: BatchStatus.DISCOUNTED,
          },
          {
            batchCode: "BRD-003",
            expiryDate: addDaysEndOfDay(5), // 5 days remaining (20% off)
            initialQuantity: 25,
            currentQuantity: 20,
            currentPrice: 4.8,
            activeDiscount: 0.2,
            status: BatchStatus.DISCOUNTED,
          },
        ],
      },
    },
  });

  // Product 2: Whole Milk 1L
  const milk = await prisma.product.create({
    data: {
      sku: "DRY-MLK-01",
      barcode: "793573189002",
      name: "Organic Whole Milk 1L",
      description: "Pasteurized organic whole milk, rich and creamy",
      basePrice: 4.5,
      categoryId: dairy.id,
      batches: {
        create: [
          {
            batchCode: "MLK-101",
            expiryDate: addDaysEndOfDay(3), // 3 days remaining (50% off)
            initialQuantity: 20,
            currentQuantity: 15,
            currentPrice: 2.25,
            activeDiscount: 0.5,
            status: BatchStatus.DISCOUNTED,
          },
          {
            batchCode: "MLK-102",
            expiryDate: addDaysEndOfDay(12), // 12 days remaining (Fresh)
            initialQuantity: 30,
            currentQuantity: 30,
            currentPrice: 4.5,
            activeDiscount: 0.0,
            status: BatchStatus.ACTIVE,
          },
        ],
      },
    },
  });

  // Product 3: Fresh Strawberries 400g
  const strawberries = await prisma.product.create({
    data: {
      sku: "PRD-STR-01",
      barcode: "793573189003",
      name: "Fresh Strawberries 400g",
      description: "Local sweet strawberries in recyclable punnet",
      basePrice: 5.2,
      categoryId: produce.id,
      batches: {
        create: [
          {
            batchCode: "STR-201",
            expiryDate: addDaysEndOfDay(-2), // EXPIRED 2 days ago!
            initialQuantity: 12,
            currentQuantity: 3,
            currentPrice: 0.0,
            activeDiscount: 1.0,
            status: BatchStatus.EXPIRED,
          },
          {
            batchCode: "STR-202",
            expiryDate: addDaysEndOfDay(6), // 6 days remaining (20% off)
            initialQuantity: 20,
            currentQuantity: 18,
            currentPrice: 4.16,
            activeDiscount: 0.2,
            status: BatchStatus.DISCOUNTED,
          },
        ],
      },
    },
  });

  // Product 4: Infant Formula Powder 800g
  const formula = await prisma.product.create({
    data: {
      sku: "INF-FRM-01",
      barcode: "793573189004",
      name: "Premium Infant Formula Stage 1 (800g)",
      description: "Nutritionally complete infant formula from birth to 6 months",
      basePrice: 28.5,
      categoryId: infantNutrition.id,
      batches: {
        create: [
          {
            batchCode: "FRM-401",
            expiryDate: addDaysEndOfDay(6), // 6 days away, but protected from discount
            initialQuantity: 15,
            currentQuantity: 12,
            currentPrice: 28.5,
            activeDiscount: 0.0,
            status: BatchStatus.ACTIVE,
          },
        ],
      },
    },
  });

  // 5. Create Initial Audit Logs
  await prisma.auditLog.createMany({
    data: [
      {
        action: AuditAction.BATCH_CREATED,
        message: "Initial inventory batch creation and system onboarding",
        metadata: { systemVersion: "1.0.0" },
      },
      {
        action: AuditAction.AUTO_MARKDOWN_APPLIED,
        message: "Automated tiered markdown: Sourdough Bread Batch BRD-002 discounted by 80% (Expires today)",
        metadata: { product: bread.name, batch: "BRD-002", discount: 0.8 },
      },
      {
        action: AuditAction.CHECKOUT_LOCK_TRIGGERED,
        message: "Batch STR-201 marked as EXPIRED; checkout locked systematically",
        metadata: { product: strawberries.name, batch: "STR-201", status: "EXPIRED" },
      },
    ],
  });

  console.log("✅ Database successfully seeded with products, batches, categories, and initial audit logs.");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
