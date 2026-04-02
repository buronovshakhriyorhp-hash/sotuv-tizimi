import { Router, type IRouter } from "express";
import { db, inventoryBatchesTable, inventoryMovementsTable, productsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { authMiddleware } from "../middlewares/auth";
import {
  CreateBatchBody,
  ListBatchesQueryParams,
  ListMovementsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/inventory/batches", authMiddleware, async (req, res): Promise<void> => {
  const queryParams = ListBatchesQueryParams.safeParse(req.query);
  const { productId } = queryParams.success ? queryParams.data : {};

  let batches;
  if (productId) {
    batches = await db
      .select()
      .from(inventoryBatchesTable)
      .where(eq(inventoryBatchesTable.productId, productId))
      .orderBy(desc(inventoryBatchesTable.createdAt));
  } else {
    batches = await db
      .select()
      .from(inventoryBatchesTable)
      .orderBy(desc(inventoryBatchesTable.createdAt));
  }

  const result = await Promise.all(
    batches.map(async (b) => {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, b.productId));
      return {
        id: b.id,
        productId: b.productId,
        productName: product?.name ?? "Unknown",
        costPrice: Number(b.costPrice),
        quantity: b.quantity,
        remainingQuantity: b.remainingQuantity,
        supplierName: b.supplierName,
        notes: b.notes,
        createdAt: b.createdAt,
      };
    })
  );

  res.json(result);
});

router.post("/inventory/batches", authMiddleware, async (req, res): Promise<void> => {
  const parsed = CreateBatchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [batch] = await db
    .insert(inventoryBatchesTable)
    .values({
      productId: parsed.data.productId,
      costPrice: String(parsed.data.costPrice),
      quantity: parsed.data.quantity,
      remainingQuantity: parsed.data.quantity,
      supplierName: parsed.data.supplierName ?? null,
      notes: parsed.data.notes ?? null,
    })
    .returning();

  // Record movement
  await db.insert(inventoryMovementsTable).values({
    productId: parsed.data.productId,
    batchId: batch.id,
    type: "in",
    quantity: parsed.data.quantity,
    costPrice: String(parsed.data.costPrice),
    notes: `Omborga qabul: ${parsed.data.supplierName ?? ""}`,
  });

  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, batch.productId));

  res.status(201).json({
    id: batch.id,
    productId: batch.productId,
    productName: product?.name ?? "Unknown",
    costPrice: Number(batch.costPrice),
    quantity: batch.quantity,
    remainingQuantity: batch.remainingQuantity,
    supplierName: batch.supplierName,
    notes: batch.notes,
    createdAt: batch.createdAt,
  });
});

router.get("/inventory/movements", authMiddleware, async (req, res): Promise<void> => {
  const queryParams = ListMovementsQueryParams.safeParse(req.query);
  const { productId, limit } = queryParams.success ? queryParams.data : {};

  let query = db
    .select()
    .from(inventoryMovementsTable)
    .$dynamic();

  if (productId) {
    query = query.where(eq(inventoryMovementsTable.productId, productId));
  }

  query = query.orderBy(desc(inventoryMovementsTable.createdAt)).limit(limit ?? 100);

  const movements = await query;

  const result = await Promise.all(
    movements.map(async (m) => {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, m.productId));
      return {
        id: m.id,
        productId: m.productId,
        productName: product?.name ?? "Unknown",
        type: m.type,
        quantity: m.quantity,
        costPrice: Number(m.costPrice),
        saleId: m.saleId,
        batchId: m.batchId,
        notes: m.notes,
        createdAt: m.createdAt,
      };
    })
  );

  res.json(result);
});

export default router;
