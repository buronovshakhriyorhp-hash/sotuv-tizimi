import { Router, type IRouter } from "express";
import { db, productsTable, categoriesTable, inventoryBatchesTable } from "@workspace/db";
import { eq, like, sql, and, or, lte } from "drizzle-orm";
import { authMiddleware } from "../middlewares/auth";
import {
  CreateProductBody,
  UpdateProductBody,
  GetProductParams,
  UpdateProductParams,
  DeleteProductParams,
  ListProductsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getProductWithStock(productId: number) {
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, productId));
  if (!product) return null;

  const batches = await db
    .select()
    .from(inventoryBatchesTable)
    .where(eq(inventoryBatchesTable.productId, productId));

  const currentStock = batches.reduce((sum, b) => sum + b.remainingQuantity, 0);
  const totalCost = batches.reduce(
    (sum, b) => sum + Number(b.costPrice) * b.remainingQuantity,
    0
  );
  const avgCostPrice = currentStock > 0 ? totalCost / currentStock : 0;

  let categoryName: string | null = null;
  if (product.categoryId) {
    const [cat] = await db
      .select()
      .from(categoriesTable)
      .where(eq(categoriesTable.id, product.categoryId));
    categoryName = cat?.name ?? null;
  }

  return {
    id: product.id,
    name: product.name,
    barcode: product.barcode,
    unit: product.unit,
    categoryId: product.categoryId,
    salePrice: Number(product.salePrice),
    minStockLevel: product.minStockLevel,
    imageUrl: product.imageUrl ?? null,
    isActive: product.isActive,
    createdAt: product.createdAt,
    currentStock,
    avgCostPrice: Math.round(avgCostPrice * 100) / 100,
    categoryName,
  };
}

router.get("/products", authMiddleware, async (req, res): Promise<void> => {
  const queryParams = ListProductsQueryParams.safeParse(req.query);
  const { search, categoryId, lowStock } = queryParams.success ? queryParams.data : {};

  let query = db.select().from(productsTable).$dynamic();

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        like(productsTable.name, `%${search}%`),
        like(productsTable.barcode ?? sql`''`, `%${search}%`)
      )
    );
  }
  if (categoryId) {
    conditions.push(eq(productsTable.categoryId, categoryId));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const products = await query.orderBy(productsTable.name);

  const results = await Promise.all(products.map((p) => getProductWithStock(p.id)));
  let filtered = results.filter(Boolean) as NonNullable<Awaited<ReturnType<typeof getProductWithStock>>>[];

  if (lowStock) {
    filtered = filtered.filter((p) => p.currentStock <= p.minStockLevel);
  }

  res.json(filtered);
});

router.post("/products", authMiddleware, async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [product] = await db
    .insert(productsTable)
    .values({
      ...parsed.data,
      salePrice: String(parsed.data.salePrice),
    })
    .returning();

  const withStock = await getProductWithStock(product.id);
  res.status(201).json(withStock);
});

router.get("/products/:id", authMiddleware, async (req, res): Promise<void> => {
  const params = GetProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const product = await getProductWithStock(params.data.id);
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(product);
});

router.patch("/products/:id", authMiddleware, async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.salePrice !== undefined) {
    updateData.salePrice = String(parsed.data.salePrice);
  }

  const [updated] = await db
    .update(productsTable)
    .set(updateData)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const withStock = await getProductWithStock(updated.id);
  res.json(withStock);
});

router.delete("/products/:id", authMiddleware, async (req, res): Promise<void> => {
  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [product] = await db
    .delete(productsTable)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
