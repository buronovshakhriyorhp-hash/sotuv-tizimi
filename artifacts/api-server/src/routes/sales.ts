import { Router, type IRouter, Request } from "express";
import { db, salesTable, saleItemsTable, productsTable, customersTable, usersTable, inventoryBatchesTable, inventoryMovementsTable } from "@workspace/db";
import { eq, desc, gte, lte, and, asc, sql } from "drizzle-orm";
import { authMiddleware, AuthUser } from "../middlewares/auth";
import {
  CreateSaleBody,
  GetSaleParams,
  ReturnSaleBody,
  ReturnSaleParams,
  MarkDeliveredParams,
  MarkPreparedParams,
  ListSalesQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function generateInvoiceNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `INV-${y}${m}${d}-${rand}`;
}

async function getSaleWithDetails(saleId: number) {
  const [sale] = await db.select().from(salesTable).where(eq(salesTable.id, saleId));
  if (!sale) return null;

  const items = await db.select().from(saleItemsTable).where(eq(saleItemsTable.saleId, saleId));

  const itemsWithProduct = await Promise.all(
    items.map(async (item) => {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
      return {
        id: item.id,
        productId: item.productId,
        productName: product?.name ?? "Unknown",
        quantity: item.quantity,
        salePrice: Number(item.salePrice),
        costPrice: Number(item.costPrice),
        discount: Number(item.discount),
        totalAmount: Number(item.totalAmount),
        profit: Number(item.profit),
      };
    })
  );

  let customerName: string | null = null;
  let customerPhone: string | null = null;
  let customerAddress: string | null = null;
  if (sale.customerId) {
    const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, sale.customerId));
    customerName = customer?.name ?? null;
    customerPhone = customer?.phone ?? null;
    customerAddress = customer?.address ?? null;
  }

  let cashierName = "System";
  if (sale.cashierId) {
    const [cashier] = await db.select().from(usersTable).where(eq(usersTable.id, sale.cashierId));
    cashierName = cashier?.fullName ?? "Unknown";
  }

  return {
    id: sale.id,
    invoiceNumber: sale.invoiceNumber,
    customerId: sale.customerId,
    customerName,
    customerPhone,
    customerAddress: sale.customerAddress ?? customerAddress,
    status: sale.status,
    paymentType: sale.paymentType,
    cashAmount: Number(sale.cashAmount),
    cardAmount: Number(sale.cardAmount),
    debtAmount: Number(sale.debtAmount),
    totalAmount: Number(sale.totalAmount),
    totalDiscount: Number(sale.totalDiscount),
    totalProfit: Number(sale.totalProfit),
    isDelivery: sale.isDelivery,
    notes: sale.notes,
    cashierName,
    items: itemsWithProduct,
    createdAt: sale.createdAt,
  };
}

router.get("/sales", authMiddleware, async (req, res): Promise<void> => {
  const queryParams = ListSalesQueryParams.safeParse(req.query);
  const { dateFrom, dateTo, customerId, status, limit } = queryParams.success ? queryParams.data : {};

  let query = db.select().from(salesTable).$dynamic();
  const conditions = [];

  if (dateFrom) conditions.push(gte(salesTable.createdAt, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(salesTable.createdAt, new Date(dateTo + "T23:59:59")));
  if (customerId) conditions.push(eq(salesTable.customerId, customerId));
  if (status) conditions.push(eq(salesTable.status, status as "pending" | "prepared" | "delivered" | "returned" | "cancelled"));

  if (conditions.length > 0) query = query.where(and(...conditions));
  query = query.orderBy(desc(salesTable.createdAt)).limit(limit ?? 100);

  const sales = await query;
  const results = await Promise.all(sales.map((s) => getSaleWithDetails(s.id)));
  res.json(results.filter(Boolean));
});

router.post("/sales", authMiddleware, async (req, res): Promise<void> => {
  const user = (req as Request & { user: AuthUser }).user;
  const parsed = CreateSaleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let { items, cashAmount = 0, cardAmount = 0, debtAmount = 0, customerId, customerName, customerPhone, isDelivery = false, customerAddress, notes } = parsed.data;

  // Find or create customer from name/phone if provided (and no customerId)
  if (!customerId && customerName) {
    if (customerPhone) {
      const existing = await db.select().from(customersTable).where(eq(customersTable.phone, customerPhone));
      if (existing.length > 0) {
        customerId = existing[0].id;
      }
    }
    if (!customerId) {
      const [newCust] = await db.insert(customersTable).values({
        name: customerName,
        phone: customerPhone ?? null,
        address: customerAddress ?? null,
        totalDebt: "0",
        totalPurchases: "0",
      }).returning();
      customerId = newCust.id;
    }
  }

  let totalAmount = 0;
  let totalDiscount = 0;
  let totalProfit = 0;

  // Validate and calculate FIFO cost for each item
  const processedItems: Array<{
    productId: number;
    quantity: number;
    salePrice: number;
    discount: number;
    costPrice: number;
    totalAmount: number;
    profit: number;
    batchDeductions: Array<{ batchId: number; qty: number; cost: number }>;
  }> = [];

  for (const item of items) {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
    if (!product) {
      res.status(400).json({ error: `Product ${item.productId} not found` });
      return;
    }

    // FIFO: get batches ordered by creation (oldest first)
    const batches = await db
      .select()
      .from(inventoryBatchesTable)
      .where(and(eq(inventoryBatchesTable.productId, item.productId)))
      .orderBy(asc(inventoryBatchesTable.createdAt));

    const availableBatches = batches.filter((b) => b.remainingQuantity > 0);
    const totalAvailable = availableBatches.reduce((sum, b) => sum + b.remainingQuantity, 0);

    if (totalAvailable < item.quantity) {
      res.status(400).json({ error: `Insufficient stock for ${product.name}: available ${totalAvailable}, requested ${item.quantity}` });
      return;
    }

    // Calculate weighted average cost using FIFO batches
    let remaining = item.quantity;
    let totalCost = 0;
    const batchDeductions: Array<{ batchId: number; qty: number; cost: number }> = [];

    for (const batch of availableBatches) {
      if (remaining <= 0) break;
      const take = Math.min(remaining, batch.remainingQuantity);
      totalCost += take * Number(batch.costPrice);
      batchDeductions.push({ batchId: batch.id, qty: take, cost: Number(batch.costPrice) });
      remaining -= take;
    }

    const avgCostPrice = totalCost / item.quantity;
    const discount = item.discount ?? 0;
    const lineTotal = item.quantity * item.salePrice - discount;
    const lineProfit = lineTotal - totalCost;

    totalAmount += lineTotal;
    totalDiscount += discount;
    totalProfit += lineProfit;

    processedItems.push({
      productId: item.productId,
      quantity: item.quantity,
      salePrice: item.salePrice,
      discount,
      costPrice: avgCostPrice,
      totalAmount: lineTotal,
      profit: lineProfit,
      batchDeductions,
    });
  }

  // Determine payment type
  const hasCash = cashAmount > 0;
  const hasCard = cardAmount > 0;
  const hasDebt = debtAmount > 0;
  let paymentType: "cash" | "card" | "debt" | "mixed" = "cash";
  if ([hasCash, hasCard, hasDebt].filter(Boolean).length > 1) paymentType = "mixed";
  else if (hasCard) paymentType = "card";
  else if (hasDebt) paymentType = "debt";

  const status = isDelivery ? "pending" : "delivered";

  // Create sale
  const [sale] = await db
    .insert(salesTable)
    .values({
      invoiceNumber: generateInvoiceNumber(),
      customerId: customerId ?? null,
      cashierId: user.id,
      status,
      paymentType,
      cashAmount: String(cashAmount),
      cardAmount: String(cardAmount),
      debtAmount: String(debtAmount),
      totalAmount: String(totalAmount),
      totalDiscount: String(totalDiscount),
      totalProfit: String(totalProfit),
      isDelivery,
      customerAddress: customerAddress ?? null,
      notes: notes ?? null,
    })
    .returning();

  // Insert items and deduct batches
  for (const item of processedItems) {
    await db.insert(saleItemsTable).values({
      saleId: sale.id,
      productId: item.productId,
      quantity: item.quantity,
      salePrice: String(item.salePrice),
      costPrice: String(item.costPrice),
      discount: String(item.discount),
      totalAmount: String(item.totalAmount),
      profit: String(item.profit),
    });

    // FIFO: deduct from batches
    for (const deduction of item.batchDeductions) {
      await db
        .update(inventoryBatchesTable)
        .set({ remainingQuantity: sql`${inventoryBatchesTable.remainingQuantity} - ${deduction.qty}` })
        .where(eq(inventoryBatchesTable.id, deduction.batchId));

      await db.insert(inventoryMovementsTable).values({
        productId: item.productId,
        batchId: deduction.batchId,
        type: "out",
        quantity: deduction.qty,
        costPrice: String(deduction.cost),
        saleId: sale.id,
        notes: `Sotildi: ${sale.invoiceNumber}`,
      });
    }
  }

  // Update customer stats if applicable
  if (customerId) {
    const [cust] = await db.select().from(customersTable).where(eq(customersTable.id, customerId));
    if (cust) {
      await db.update(customersTable).set({
        totalDebt: String(Number(cust.totalDebt) + debtAmount),
        totalPurchases: String(Number(cust.totalPurchases) + totalAmount),
      }).where(eq(customersTable.id, customerId));
    }
  }

  const result = await getSaleWithDetails(sale.id);
  res.status(201).json(result);
});

router.get("/sales/:id", authMiddleware, async (req, res): Promise<void> => {
  const params = GetSaleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const sale = await getSaleWithDetails(params.data.id);
  if (!sale) {
    res.status(404).json({ error: "Sale not found" });
    return;
  }

  res.json(sale);
});

router.post("/sales/:id/return", authMiddleware, async (req, res): Promise<void> => {
  const params = ReturnSaleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = ReturnSaleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [sale] = await db.select().from(salesTable).where(eq(salesTable.id, params.data.id));
  if (!sale) {
    res.status(404).json({ error: "Sale not found" });
    return;
  }

  if (sale.status === "returned") {
    res.status(400).json({ error: "Sale already returned" });
    return;
  }

  // Return items to inventory
  if (parsed.data.returnItems) {
    for (const ri of parsed.data.returnItems) {
      const [saleItem] = await db
        .select()
        .from(saleItemsTable)
        .where(eq(saleItemsTable.id, ri.saleItemId));

      if (saleItem) {
        // Add back to a new batch
        const [newBatch] = await db.insert(inventoryBatchesTable).values({
          productId: saleItem.productId,
          costPrice: saleItem.costPrice,
          quantity: ri.quantity,
          remainingQuantity: ri.quantity,
          notes: `Qaytarildi: ${sale.invoiceNumber}`,
        }).returning();

        await db.insert(inventoryMovementsTable).values({
          productId: saleItem.productId,
          batchId: newBatch.id,
          type: "return",
          quantity: ri.quantity,
          costPrice: saleItem.costPrice,
          saleId: sale.id,
          notes: `Qaytarildi: ${sale.invoiceNumber}`,
        });
      }
    }
  }

  // Reverse customer debt if applicable
  if (sale.customerId && Number(sale.debtAmount) > 0) {
    const [cust] = await db.select().from(customersTable).where(eq(customersTable.id, sale.customerId));
    if (cust) {
      const newDebt = Math.max(0, Number(cust.totalDebt) - Number(sale.debtAmount));
      await db.update(customersTable).set({ totalDebt: String(newDebt) }).where(eq(customersTable.id, sale.customerId));
    }
  }

  const [updated] = await db
    .update(salesTable)
    .set({ status: "returned", notes: parsed.data.reason })
    .where(eq(salesTable.id, params.data.id))
    .returning();

  const result = await getSaleWithDetails(updated.id);
  res.json(result);
});

router.post("/sales/:id/deliver", authMiddleware, async (req, res): Promise<void> => {
  const params = MarkDeliveredParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [updated] = await db
    .update(salesTable)
    .set({ status: "delivered" })
    .where(eq(salesTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Sale not found" });
    return;
  }

  const result = await getSaleWithDetails(updated.id);
  res.json(result);
});

router.post("/sales/:id/prepare", authMiddleware, async (req, res): Promise<void> => {
  const params = MarkPreparedParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [updated] = await db
    .update(salesTable)
    .set({ status: "prepared" })
    .where(eq(salesTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Sale not found" });
    return;
  }

  const result = await getSaleWithDetails(updated.id);
  res.json(result);
});

export default router;
