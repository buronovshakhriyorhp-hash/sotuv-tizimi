import { Router, type IRouter } from "express";
import { db, expensesTable } from "@workspace/db";
import { eq, desc, gte, lte, and, like } from "drizzle-orm";
import { authMiddleware } from "../middlewares/auth";
import {
  CreateExpenseBody,
  DeleteExpenseParams,
  ListExpensesQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/expenses", authMiddleware, async (req, res): Promise<void> => {
  const queryParams = ListExpensesQueryParams.safeParse(req.query);
  const { dateFrom, dateTo, category } = queryParams.success ? queryParams.data : {};

  let query = db.select().from(expensesTable).$dynamic();
  const conditions = [];

  if (dateFrom) conditions.push(gte(expensesTable.createdAt, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(expensesTable.createdAt, new Date(dateTo + "T23:59:59")));
  if (category) conditions.push(like(expensesTable.category, `%${category}%`));

  if (conditions.length > 0) query = query.where(and(...conditions));
  query = query.orderBy(desc(expensesTable.createdAt));

  const expenses = await query;
  res.json(
    expenses.map((e) => ({
      id: e.id,
      category: e.category,
      description: e.description,
      amount: Number(e.amount),
      createdAt: e.createdAt,
    }))
  );
});

router.post("/expenses", authMiddleware, async (req, res): Promise<void> => {
  const parsed = CreateExpenseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [expense] = await db
    .insert(expensesTable)
    .values({ ...parsed.data, amount: String(parsed.data.amount) })
    .returning();

  res.status(201).json({
    id: expense.id,
    category: expense.category,
    description: expense.description,
    amount: Number(expense.amount),
    createdAt: expense.createdAt,
  });
});

router.delete("/expenses/:id", authMiddleware, async (req, res): Promise<void> => {
  const params = DeleteExpenseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [expense] = await db
    .delete(expensesTable)
    .where(eq(expensesTable.id, params.data.id))
    .returning();

  if (!expense) {
    res.status(404).json({ error: "Expense not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
