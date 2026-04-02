import { Router, type IRouter } from "express";
import { db, salesTable, saleItemsTable, expensesTable, customersTable, productsTable, inventoryBatchesTable } from "@workspace/db";
import { gte, lte, and, eq, sum, count, sql, desc } from "drizzle-orm";
import { authMiddleware } from "../middlewares/auth";
import {
  GetDashboardStatsQueryParams,
  GetProfitLossQueryParams,
  GetTopProductsQueryParams,
  GetCashSummaryQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function startOfDay(d: Date): Date {
  const result = new Date(d);
  result.setHours(0, 0, 0, 0);
  return result;
}

function endOfDay(d: Date): Date {
  const result = new Date(d);
  result.setHours(23, 59, 59, 999);
  return result;
}

router.get("/reports/dashboard", authMiddleware, async (req, res): Promise<void> => {
  const queryParams = GetDashboardStatsQueryParams.safeParse(req.query);
  const today = new Date();
  const dayStart = startOfDay(today);
  const dayEnd = endOfDay(today);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  // Today's sales
  const todaySalesRows = await db
    .select()
    .from(salesTable)
    .where(
      and(
        gte(salesTable.createdAt, dayStart),
        lte(salesTable.createdAt, dayEnd),
        sql`${salesTable.status} != 'returned'`
      )
    );

  const todaySales = todaySalesRows.reduce((sum, s) => sum + Number(s.totalAmount), 0);
  const todayProfit = todaySalesRows.reduce((sum, s) => sum + Number(s.totalProfit), 0);
  const todaySaleCount = todaySalesRows.length;

  // Month sales
  const monthSalesRows = await db
    .select()
    .from(salesTable)
    .where(
      and(
        gte(salesTable.createdAt, monthStart),
        sql`${salesTable.status} != 'returned'`
      )
    );

  const monthSales = monthSalesRows.reduce((sum, s) => sum + Number(s.totalAmount), 0);
  const monthProfit = monthSalesRows.reduce((sum, s) => sum + Number(s.totalProfit), 0);

  // Total debt
  const allCustomers = await db.select().from(customersTable);
  const totalDebt = allCustomers.reduce((sum, c) => sum + Number(c.totalDebt), 0);

  // Low stock
  const allProducts = await db.select().from(productsTable).where(eq(productsTable.isActive, true));
  let lowStockCount = 0;
  for (const product of allProducts) {
    const batches = await db.select().from(inventoryBatchesTable).where(eq(inventoryBatchesTable.productId, product.id));
    const stock = batches.reduce((sum, b) => sum + b.remainingQuantity, 0);
    if (stock <= product.minStockLevel) lowStockCount++;
  }

  // Pending deliveries
  const pendingDeliveries = await db
    .select()
    .from(salesTable)
    .where(and(eq(salesTable.isDelivery, true), eq(salesTable.status, "pending")));

  // Cash in register
  const cashInRegister = todaySalesRows.reduce((sum, s) => sum + Number(s.cashAmount), 0);

  // Top products today
  const todayItems = await db
    .select()
    .from(saleItemsTable)
    .innerJoin(salesTable, eq(saleItemsTable.saleId, salesTable.id))
    .where(
      and(
        gte(salesTable.createdAt, dayStart),
        lte(salesTable.createdAt, dayEnd),
        sql`${salesTable.status} != 'returned'`
      )
    );

  const productMap = new Map<number, { productId: number; productName: string; totalQuantity: number; totalRevenue: number; totalProfit: number }>();
  for (const row of todayItems) {
    const item = row.sale_items;
    const existing = productMap.get(item.productId);
    if (existing) {
      existing.totalQuantity += item.quantity;
      existing.totalRevenue += Number(item.totalAmount);
      existing.totalProfit += Number(item.profit);
    } else {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
      productMap.set(item.productId, {
        productId: item.productId,
        productName: product?.name ?? "Unknown",
        totalQuantity: item.quantity,
        totalRevenue: Number(item.totalAmount),
        totalProfit: Number(item.profit),
      });
    }
  }

  const topProductsToday = Array.from(productMap.values())
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, 5);

  // Recent sales
  const recentSalesRows = await db
    .select()
    .from(salesTable)
    .orderBy(desc(salesTable.createdAt))
    .limit(5);

  const recentSales = await Promise.all(
    recentSalesRows.map(async (sale) => {
      const items = await db.select().from(saleItemsTable).where(eq(saleItemsTable.saleId, sale.id));
      let customerName = null;
      if (sale.customerId) {
        const [cust] = await db.select().from(customersTable).where(eq(customersTable.id, sale.customerId));
        customerName = cust?.name ?? null;
      }
      return {
        id: sale.id,
        invoiceNumber: sale.invoiceNumber,
        customerId: sale.customerId,
        customerName,
        customerPhone: null,
        customerAddress: sale.customerAddress,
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
        cashierName: "Kassir",
        items: items.map((i) => ({
          id: i.id,
          productId: i.productId,
          productName: "Product",
          quantity: i.quantity,
          salePrice: Number(i.salePrice),
          costPrice: Number(i.costPrice),
          discount: Number(i.discount),
          totalAmount: Number(i.totalAmount),
          profit: Number(i.profit),
        })),
        createdAt: sale.createdAt,
      };
    })
  );

  res.json({
    todaySales,
    todayProfit,
    todaySaleCount,
    totalDebt,
    lowStockCount,
    pendingDeliveries: pendingDeliveries.length,
    monthSales,
    monthProfit,
    cashInRegister,
    topProductsToday,
    recentSales,
  });
});

router.get("/reports/profit-loss", authMiddleware, async (req, res): Promise<void> => {
  const queryParams = GetProfitLossQueryParams.safeParse(req.query);
  const { dateFrom, dateTo, groupBy = "day" } = queryParams.success ? queryParams.data : {};

  const from = dateFrom ? new Date(dateFrom) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const to = dateTo ? new Date(dateTo + "T23:59:59") : new Date();

  const salesRows = await db
    .select()
    .from(salesTable)
    .where(
      and(
        gte(salesTable.createdAt, from),
        lte(salesTable.createdAt, to),
        sql`${salesTable.status} != 'returned'`
      )
    )
    .orderBy(salesTable.createdAt);

  const expensesRows = await db
    .select()
    .from(expensesTable)
    .where(and(gte(expensesTable.createdAt, from), lte(expensesTable.createdAt, to)));

  // Group by period
  const periodMap = new Map<string, {
    period: string;
    revenue: number;
    costOfGoods: number;
    grossProfit: number;
    expenses: number;
    netProfit: number;
    saleCount: number;
  }>();

  function getPeriodKey(date: Date): string {
    if (groupBy === "month") {
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    } else if (groupBy === "week") {
      const weekNum = Math.ceil(date.getDate() / 7);
      return `${date.getFullYear()}-W${weekNum}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    }
    return date.toISOString().split("T")[0];
  }

  for (const sale of salesRows) {
    const key = getPeriodKey(new Date(sale.createdAt));
    const existing = periodMap.get(key);
    const revenue = Number(sale.totalAmount);
    const costOfGoods = revenue - Number(sale.totalProfit);
    if (existing) {
      existing.revenue += revenue;
      existing.costOfGoods += costOfGoods;
      existing.grossProfit += Number(sale.totalProfit);
      existing.saleCount++;
    } else {
      periodMap.set(key, {
        period: key,
        revenue,
        costOfGoods,
        grossProfit: Number(sale.totalProfit),
        expenses: 0,
        netProfit: 0,
        saleCount: 1,
      });
    }
  }

  for (const expense of expensesRows) {
    const key = getPeriodKey(new Date(expense.createdAt));
    const existing = periodMap.get(key);
    if (existing) {
      existing.expenses += Number(expense.amount);
    } else {
      periodMap.set(key, {
        period: key,
        revenue: 0,
        costOfGoods: 0,
        grossProfit: 0,
        expenses: Number(expense.amount),
        netProfit: 0,
        saleCount: 0,
      });
    }
  }

  const result = Array.from(periodMap.values())
    .sort((a, b) => a.period.localeCompare(b.period))
    .map((p) => ({ ...p, netProfit: p.grossProfit - p.expenses }));

  res.json(result);
});

router.get("/reports/top-products", authMiddleware, async (req, res): Promise<void> => {
  const queryParams = GetTopProductsQueryParams.safeParse(req.query);
  const { limit = 10, dateFrom, dateTo } = queryParams.success ? queryParams.data : {};

  const from = dateFrom ? new Date(dateFrom) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const to = dateTo ? new Date(dateTo + "T23:59:59") : new Date();

  const items = await db
    .select()
    .from(saleItemsTable)
    .innerJoin(salesTable, eq(saleItemsTable.saleId, salesTable.id))
    .where(
      and(
        gte(salesTable.createdAt, from),
        lte(salesTable.createdAt, to),
        sql`${salesTable.status} != 'returned'`
      )
    );

  const productMap = new Map<number, { productId: number; productName: string; totalQuantity: number; totalRevenue: number; totalProfit: number }>();

  for (const row of items) {
    const item = row.sale_items;
    const existing = productMap.get(item.productId);
    if (existing) {
      existing.totalQuantity += item.quantity;
      existing.totalRevenue += Number(item.totalAmount);
      existing.totalProfit += Number(item.profit);
    } else {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
      productMap.set(item.productId, {
        productId: item.productId,
        productName: product?.name ?? "Unknown",
        totalQuantity: item.quantity,
        totalRevenue: Number(item.totalAmount),
        totalProfit: Number(item.profit),
      });
    }
  }

  const result = Array.from(productMap.values())
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, limit);

  res.json(result);
});

router.get("/reports/cash-summary", authMiddleware, async (req, res): Promise<void> => {
  const queryParams = GetCashSummaryQueryParams.safeParse(req.query);
  const { dateFrom, dateTo } = queryParams.success ? queryParams.data : {};

  const from = dateFrom ? new Date(dateFrom) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const to = dateTo ? new Date(dateTo + "T23:59:59") : new Date();

  const salesRows = await db
    .select()
    .from(salesTable)
    .where(
      and(
        gte(salesTable.createdAt, from),
        lte(salesTable.createdAt, to),
        sql`${salesTable.status} != 'returned'`
      )
    );

  const expensesRows = await db
    .select()
    .from(expensesTable)
    .where(and(gte(expensesTable.createdAt, from), lte(expensesTable.createdAt, to)));

  const totalCash = salesRows.reduce((sum, s) => sum + Number(s.cashAmount), 0);
  const totalCard = salesRows.reduce((sum, s) => sum + Number(s.cardAmount), 0);
  const totalDebt = salesRows.reduce((sum, s) => sum + Number(s.debtAmount), 0);
  const totalSales = salesRows.reduce((sum, s) => sum + Number(s.totalAmount), 0);
  const totalExpenses = expensesRows.reduce((sum, e) => sum + Number(e.amount), 0);
  const netCash = totalCash + totalCard - totalExpenses;

  res.json({ totalCash, totalCard, totalDebt, totalSales, totalExpenses, netCash });
});

router.get("/reports/pending-deliveries", authMiddleware, async (req, res): Promise<void> => {
  const pendingSales = await db
    .select()
    .from(salesTable)
    .where(and(eq(salesTable.isDelivery, true), eq(salesTable.status, "pending")))
    .orderBy(salesTable.createdAt);

  const results = await Promise.all(
    pendingSales.map(async (sale) => {
      const items = await db.select().from(saleItemsTable).where(eq(saleItemsTable.saleId, sale.id));
      let customerName = null;
      let customerPhone = null;
      if (sale.customerId) {
        const [cust] = await db.select().from(customersTable).where(eq(customersTable.id, sale.customerId));
        customerName = cust?.name ?? null;
        customerPhone = cust?.phone ?? null;
      }
      return {
        id: sale.id,
        invoiceNumber: sale.invoiceNumber,
        customerId: sale.customerId,
        customerName,
        customerPhone,
        customerAddress: sale.customerAddress,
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
        cashierName: "Kassir",
        items: items.map((i) => ({
          id: i.id,
          productId: i.productId,
          productName: "Mahsulot",
          quantity: i.quantity,
          salePrice: Number(i.salePrice),
          costPrice: Number(i.costPrice),
          discount: Number(i.discount),
          totalAmount: Number(i.totalAmount),
          profit: Number(i.profit),
        })),
        createdAt: sale.createdAt,
      };
    })
  );

  res.json(results);
});

export default router;
