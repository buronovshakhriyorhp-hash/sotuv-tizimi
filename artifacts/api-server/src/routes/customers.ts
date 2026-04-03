import { Router, type IRouter } from "express";
import { db, customersTable } from "@workspace/db";
import { eq, like, sql, gt } from "drizzle-orm";
import { authMiddleware } from "../middlewares/auth";
import {
  CreateCustomerBody,
  UpdateCustomerBody,
  GetCustomerParams,
  UpdateCustomerParams,
  PayCustomerDebtBody,
  PayCustomerDebtParams,
  ListCustomersQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function formatCustomer(c: typeof customersTable.$inferSelect) {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    address: c.address,
    totalDebt: Number(c.totalDebt),
    totalPurchases: Number(c.totalPurchases),
    bonusPoints: c.bonusPoints ?? 0,
    createdAt: c.createdAt,
  };
}

router.get("/customers", authMiddleware, async (req, res): Promise<void> => {
  const queryParams = ListCustomersQueryParams.safeParse(req.query);
  const { search, hasDebt } = queryParams.success ? queryParams.data : {};

  let query = db.select().from(customersTable).$dynamic();

  if (search) {
    query = query.where(like(customersTable.name, `%${search}%`));
  }
  if (hasDebt) {
    query = query.where(gt(customersTable.totalDebt, "0"));
  }

  const customers = await query.orderBy(customersTable.name);
  res.json(customers.map(formatCustomer));
});

router.post("/customers", authMiddleware, async (req, res): Promise<void> => {
  const parsed = CreateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [customer] = await db.insert(customersTable).values(parsed.data).returning();
  res.status(201).json(formatCustomer(customer));
});

router.get("/customers/:id", authMiddleware, async (req, res): Promise<void> => {
  const params = GetCustomerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [customer] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.id, params.data.id));

  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  res.json(formatCustomer(customer));
});

router.patch("/customers/:id", authMiddleware, async (req, res): Promise<void> => {
  const params = UpdateCustomerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [customer] = await db
    .update(customersTable)
    .set(parsed.data)
    .where(eq(customersTable.id, params.data.id))
    .returning();

  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  res.json(formatCustomer(customer));
});

router.post("/customers/:id/pay-debt", authMiddleware, async (req, res): Promise<void> => {
  const params = PayCustomerDebtParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = PayCustomerDebtBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [customer] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.id, params.data.id));

  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  const currentDebt = Number(customer.totalDebt);
  const payment = parsed.data.amount;
  const newDebt = Math.max(0, currentDebt - payment);

  const [updated] = await db
    .update(customersTable)
    .set({ totalDebt: String(newDebt) })
    .where(eq(customersTable.id, params.data.id))
    .returning();

  res.json(formatCustomer(updated));
});

export default router;
