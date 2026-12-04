/**
 * @module openapi
 * @description OpenAPI 3.0 specification document for the Smart Perishable Inventory Engine API.
 * This schema is served at GET /api-docs by swagger-ui-express and provides
 * interactive documentation for all REST endpoints.
 */

export const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "Smart Perishable Inventory Engine API",
    description:
      "A production-grade REST API for automated dynamic pricing, batch lifecycle management, and expiry-safe POS checkout. " +
      "Features a Strategy Pattern markdown engine, FEFO inventory allocation, serializable transaction checkout guards, " +
      "a time-travel simulation clock for academic demonstration, and a full regulatory audit trail.",
    version: "1.0.0",
    contact: {
      name: "Mubarak Muhammad Yahaya",
    },
    license: {
      name: "MIT",
    },
  },
  servers: [
    {
      url: "http://localhost:4000",
      description: "Local Development Server",
    },
  ],
  tags: [
    { name: "System", description: "Health checks and system status" },
    { name: "Inventory", description: "Batch intake, listing, health, and disposal" },
    { name: "POS", description: "Point-of-sale barcode scanning and checkout processing" },
    { name: "Pricing", description: "On-demand markdown recalculation engine" },
    { name: "Simulation", description: "Virtual time-travel clock for demonstration and testing" },
    { name: "Analytics", description: "Salvage ROI reports and audit trail logs" },
  ],
  paths: {
    "/health": {
      get: {
        tags: ["System"],
        summary: "API Health Check",
        description: "Returns service status and the current virtual simulation time.",
        operationId: "getHealth",
        responses: {
          "200": {
            description: "Service is healthy",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    status: { type: "string", example: "ok" },
                    service: { type: "string", example: "Smart Perishable Inventory Engine API" },
                    timestamp: { type: "string", format: "date-time" },
                    simulatedTime: { type: "string", format: "date-time" },
                    isSimulated: { type: "boolean" },
                  },
                },
              },
            },
          },
        },
      },
    },

    "/api/inventory/batches": {
      get: {
        tags: ["Inventory"],
        summary: "List all batches with health diagnostics",
        description:
          "Returns all non-disposed batches sorted by FEFO order. Each batch includes a computed health label " +
          "(FRESH | ATTENTION | EXPIRING_SOON | CRITICAL | EXPIRED) and the active discount percentage.",
        operationId: "getBatches",
        responses: {
          "200": {
            description: "Array of batch health records",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/BatchHealthRecord" },
                },
              },
            },
          },
        },
      },
    },

    "/api/inventory/batches/inward": {
      post: {
        tags: ["Inventory"],
        summary: "Receive a new perishable batch",
        description:
          "Creates a new batch for a product with a specified quantity and expiry date. " +
          "The pricing engine immediately evaluates the batch and applies appropriate markdown if applicable.",
        operationId: "createBatch",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/InwardBatchRequest" },
            },
          },
        },
        responses: {
          "201": {
            description: "Batch created successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    message: { type: "string" },
                    batch: { $ref: "#/components/schemas/BatchHealthRecord" },
                  },
                },
              },
            },
          },
          "400": { description: "Validation error (missing fields, past expiry date, etc.)" },
          "404": { description: "Product not found" },
        },
      },
    },

    "/api/inventory/batches/{batchId}/dispose": {
      post: {
        tags: ["Inventory"],
        summary: "Dispose a batch (write-off)",
        description:
          "Marks a batch as DISPOSED, records a spoilage write-off in the audit trail, " +
          "and removes it from sellable inventory. This action is irreversible.",
        operationId: "disposeBatch",
        parameters: [
          {
            name: "batchId",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  reason: { type: "string", example: "Floor clearance — spoilage detected" },
                },
                required: ["reason"],
              },
            },
          },
        },
        responses: {
          "200": { description: "Batch disposed and audit entry created" },
          "404": { description: "Batch not found" },
        },
      },
    },

    "/api/inventory/products": {
      get: {
        tags: ["Inventory"],
        summary: "List all products",
        description: "Returns all registered products with their category and base price.",
        operationId: "getProducts",
        responses: {
          "200": {
            description: "Array of products",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Product" },
                },
              },
            },
          },
        },
      },
    },

    "/api/pos/scan/{barcode}": {
      get: {
        tags: ["POS"],
        summary: "Scan a product barcode",
        description:
          "Looks up the nearest-expiry (FEFO) sellable batch for a given barcode. " +
          "Returns the batch with active pricing and markdown information. " +
          "Throws HTTP 422 immediately if all matching batches are expired.",
        operationId: "scanBarcode",
        parameters: [
          {
            name: "barcode",
            in: "path",
            required: true,
            schema: { type: "string", example: "793573189002" },
            description: "Product EAN-13 barcode",
          },
        ],
        responses: {
          "200": {
            description: "Product scanned successfully — FEFO batch resolved",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ScanResult" },
              },
            },
          },
          "404": { description: "No product with this barcode found" },
          "422": {
            description: "Checkout lock triggered — product batch is expired",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ExpiredErrorResponse" },
              },
            },
          },
        },
      },
    },

    "/api/pos/checkout": {
      post: {
        tags: ["POS"],
        summary: "Process POS checkout",
        description:
          "Processes a cart of batch items in a Serializable PostgreSQL transaction. " +
          "Performs row-level locking (SELECT FOR UPDATE) to prevent concurrent over-selling. " +
          "If any item in the cart is expired, the entire transaction is rolled back and HTTP 422 is returned.",
        operationId: "processCheckout",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  items: {
                    type: "array",
                    items: { $ref: "#/components/schemas/CartItem" },
                  },
                },
                required: ["items"],
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Checkout completed — receipt generated",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Receipt" },
              },
            },
          },
          "400": { description: "Validation error — empty cart or missing fields" },
          "409": { description: "Insufficient stock for a requested quantity" },
          "422": {
            description: "Checkout lock — expired product in cart",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ExpiredErrorResponse" },
              },
            },
          },
        },
      },
    },

    "/api/pricing/recalculate": {
      post: {
        tags: ["Pricing"],
        summary: "Trigger on-demand pricing recalculation",
        description:
          "Forces the PricingEngineService to re-evaluate all ACTIVE and DISCOUNTED batches " +
          "against the current (or simulated) system clock. Transitions batches through markdown tiers " +
          "and flags expired batches. This runs automatically via scheduled cron at midnight UTC.",
        operationId: "recalculatePricing",
        responses: {
          "200": {
            description: "Recalculation complete",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    message: { type: "string" },
                    updatedCount: { type: "number" },
                    expiredCount: { type: "number" },
                    duration: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    },

    "/api/simulation/clock": {
      get: {
        tags: ["Simulation"],
        summary: "Get current simulation clock state",
        description: "Returns the system clock status — real-time or simulated virtual date.",
        operationId: "getClock",
        responses: {
          "200": {
            description: "Clock state",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ClockStatus" },
              },
            },
          },
        },
      },
    },

    "/api/simulation/advance": {
      post: {
        tags: ["Simulation"],
        summary: "Advance the simulation clock",
        description:
          "Advances the virtual clock by N days, then immediately triggers pricing recalculation. " +
          "This is the core of the Time-Travel Demo — advancing time makes items transition " +
          "through markdown tiers and expire without waiting for real calendar days.",
        operationId: "advanceClock",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  days: { type: "integer", minimum: 1, maximum: 90, example: 3 },
                },
                required: ["days"],
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Clock advanced and pricing recalculated",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    newTime: { type: "string", format: "date-time" },
                    pricingResult: { type: "object" },
                  },
                },
              },
            },
          },
        },
      },
    },

    "/api/simulation/reset": {
      post: {
        tags: ["Simulation"],
        summary: "Reset the clock to real-time",
        description: "Clears simulation mode and restores the engine to wall-clock time.",
        operationId: "resetClock",
        responses: {
          "200": { description: "Clock reset to real-time" },
        },
      },
    },

    "/api/analytics/salvage-report": {
      get: {
        tags: ["Analytics"],
        summary: "Salvage ROI report",
        description:
          "Calculates and returns the revenue salvaged from markdown pricing vs. the cost of spoilage write-offs. " +
          "This is the core business value metric of the engine.",
        operationId: "getSalvageReport",
        responses: {
          "200": {
            description: "Salvage analytics report",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SalvageReport" },
              },
            },
          },
        },
      },
    },

    "/api/analytics/audit-logs": {
      get: {
        tags: ["Analytics"],
        summary: "Retrieve audit trail logs",
        description:
          "Returns the most recent N system audit events including automated markdowns, " +
          "checkout lock triggers, and manual disposal entries.",
        operationId: "getAuditLogs",
        parameters: [
          {
            name: "limit",
            in: "query",
            required: false,
            schema: { type: "integer", default: 50, minimum: 1, maximum: 200 },
          },
        ],
        responses: {
          "200": {
            description: "Array of audit log entries",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/AuditLog" },
                },
              },
            },
          },
        },
      },
    },
  },

  components: {
    schemas: {
      BatchHealthRecord: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          batchCode: { type: "string", example: "MLK-101" },
          productName: { type: "string", example: "Organic Whole Milk 1L" },
          sku: { type: "string", example: "MILK-ORG-1L" },
          categoryName: { type: "string", example: "Dairy" },
          isDiscountable: { type: "boolean" },
          expiryDate: { type: "string", format: "date-time" },
          daysRemaining: { type: "integer", example: 3 },
          initialQuantity: { type: "integer", example: 50 },
          currentQuantity: { type: "integer", example: 44 },
          basePrice: { type: "number", format: "float", example: 4.5 },
          currentPrice: { type: "number", format: "float", example: 2.25 },
          activeDiscount: { type: "number", format: "float", example: 0.5 },
          status: {
            type: "string",
            enum: ["ACTIVE", "DISCOUNTED", "EXPIRED", "DISPOSED", "SOLD_OUT"],
          },
          health: {
            type: "string",
            enum: ["FRESH", "ATTENTION", "EXPIRING_SOON", "CRITICAL", "EXPIRED"],
          },
        },
      },

      InwardBatchRequest: {
        type: "object",
        required: ["productId", "expiryDate", "quantity"],
        properties: {
          productId: { type: "string", format: "uuid" },
          expiryDate: {
            type: "string",
            format: "date",
            example: "2026-12-05",
            description: "Must be a future date",
          },
          quantity: { type: "integer", minimum: 1, example: 24 },
        },
      },

      Product: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          sku: { type: "string" },
          barcode: { type: "string" },
          name: { type: "string" },
          basePrice: { type: "number" },
          categoryId: { type: "string" },
          categoryName: { type: "string" },
          strategyType: { type: "string", enum: ["TIERED_STEP", "LINEAR_DECAY"] },
          isDiscountable: { type: "boolean" },
        },
      },

      ScanResult: {
        type: "object",
        properties: {
          batchId: { type: "string", format: "uuid" },
          batchCode: { type: "string" },
          productId: { type: "string", format: "uuid" },
          productName: { type: "string" },
          barcode: { type: "string" },
          sku: { type: "string" },
          basePrice: { type: "number" },
          currentPrice: { type: "number" },
          activeDiscount: { type: "number", description: "Discount ratio e.g. 0.5 = 50% off" },
          tierLabel: { type: "string", example: "3-Day Near-Expiry Markdown" },
          expiryDate: { type: "string", format: "date-time" },
          daysRemaining: { type: "integer" },
          currentQuantity: { type: "integer" },
          status: { type: "string" },
        },
      },

      CartItem: {
        type: "object",
        required: ["batchId", "quantity"],
        properties: {
          batchId: { type: "string", format: "uuid" },
          quantity: { type: "integer", minimum: 1 },
        },
      },

      Receipt: {
        type: "object",
        properties: {
          receiptNumber: { type: "string", example: "REC-20261126-A1B2" },
          totalGross: { type: "number" },
          totalDiscount: { type: "number" },
          totalNet: { type: "number" },
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                productName: { type: "string" },
                batchCode: { type: "string" },
                quantity: { type: "integer" },
                unitPrice: { type: "number" },
                discountPaid: { type: "number" },
                lineTotal: { type: "number" },
              },
            },
          },
        },
      },

      ClockStatus: {
        type: "object",
        properties: {
          currentTime: { type: "string", format: "date-time" },
          isSimulated: { type: "boolean" },
          simulatedTime: { type: "string", format: "date-time", nullable: true },
        },
      },

      SalvageReport: {
        type: "object",
        properties: {
          totalTransactionsCount: { type: "integer" },
          totalGrossRevenue: { type: "number" },
          totalSalvagedRevenue: { type: "number" },
          totalSpoilageLoss: { type: "number" },
          totalNetRevenue: { type: "number" },
          salvageRatePercentage: { type: "number" },
          batchesExpiringWithin3DaysCount: { type: "integer" },
          totalActiveItems: { type: "integer" },
          totalExpiredItems: { type: "integer" },
        },
      },

      AuditLog: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          batchId: { type: "string", format: "uuid", nullable: true },
          action: {
            type: "string",
            enum: [
              "AUTO_MARKDOWN_APPLIED",
              "CHECKOUT_LOCK_TRIGGERED",
              "STOCK_DISPOSED",
              "STOCK_DEPLETED",
              "MANUAL_OVERRIDE",
            ],
          },
          message: { type: "string" },
          metadata: { type: "object", nullable: true },
          timestamp: { type: "string", format: "date-time" },
        },
      },

      ExpiredErrorResponse: {
        type: "object",
        properties: {
          error: { type: "string", example: "EXPIRED_PRODUCT" },
          message: { type: "string", example: "Product in batch MLK-101 is expired and cannot be sold." },
          batchCode: { type: "string" },
          expiryDate: { type: "string", format: "date-time" },
        },
      },
    },
  },
};
