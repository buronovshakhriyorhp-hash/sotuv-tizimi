import { Router, type IRouter } from "express";
import { db, shiftsTable, usersTable, salesTable } from "@workspace/db";
import { eq, desc, and, gte, sum } from "drizzle-orm";
import { authMiddleware } from "../middlewares/auth";
import type { AuthUser } from "../middlewares/auth";
import type { Request } from "express";

const router: IRouter = Router();

function fmtShift(s: typeof shiftsTable.$inferSelect, user?: typeof usersTable.$inferSelect) {
  return {
    id: s.id,
    userId: s.userId,
    userName: user?.fullName ?? null,
    status: s.status,
    openedAt: s.openedAt,
    closedAt: s.closedAt,
    openingCash: Number(s.openingCash),
    closingCash: s.closingCash !== null ? Number(s.closingCash) : null,
    totalSales: Number(s.totalSales),
    totalCash: Number(s.totalCash),
    totalCard: Number(s.totalCard),
    totalDebt: Number(s.totalDebt),
    salesCount: s.salesCount,
    notes: s.notes,
    createdAt: s.createdAt,
  };
}

router.get("/shifts", authMiddleware, async (req, res): Promise<void> => {
  const rows = await db
    .select({ shift: shiftsTable, user: usersTable })
    .from(shiftsTable)
    .leftJoin(usersTable, eq(shiftsTable.userId, usersTable.id))
    .orderBy(desc(shiftsTable.openedAt))
    .limit(50);

  res.json(rows.map((r) => fmtShift(r.shift, r.user ?? undefined)));
});

router.get("/shifts/current", authMiddleware, async (req, res): Promise<void> => {
  const userId = (req as Request & { user: AuthUser }).user?.id;

  const [row] = await db
    .select({ shift: shiftsTable, user: usersTable })
    .from(shiftsTable)
    .leftJoin(usersTable, eq(shiftsTable.userId, usersTable.id))
    .where(and(eq(shiftsTable.userId, userId), eq(shiftsTable.status, "open")))
    .orderBy(desc(shiftsTable.openedAt))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "No open shift found" });
    return;
  }

  res.json(fmtShift(row.shift, row.user ?? undefined));
});

router.post("/shifts/open", authMiddleware, async (req, res): Promise<void> => {
  const userId = (req as Request & { user: AuthUser }).user?.id;
  const openingCash = Number(req.body?.openingCash ?? 0);
  const notes = req.body?.notes ?? null;

  const existingOpen = await db
    .select()
    .from(shiftsTable)
    .where(and(eq(shiftsTable.userId, userId), eq(shiftsTable.status, "open")))
    .limit(1);

  if (existingOpen.length > 0) {
    res.status(400).json({ error: "Sizda allaqachon ochiq smena bor" });
    return;
  }

  const [shift] = await db
    .insert(shiftsTable)
    .values({ userId, openingCash: String(openingCash), notes })
    .returning();

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  res.status(201).json(fmtShift(shift, user));
});

router.post("/shifts/:id/close", authMiddleware, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const closingCash = Number(req.body?.closingCash ?? 0);
  const notes = req.body?.notes ?? null;

  const [existingShift] = await db.select().from(shiftsTable).where(eq(shiftsTable.id, id));
  if (!existingShift) { res.status(404).json({ error: "Smena topilmadi" }); return; }
  if (existingShift.status === "closed") { res.status(400).json({ error: "Smena allaqachon yopilgan" }); return; }

  const [salesAgg] = await db
    .select({
      totalAmount: sum(salesTable.totalAmount),
      totalCash: sum(salesTable.cashAmount),
      totalCard: sum(salesTable.cardAmount),
      totalDebt: sum(salesTable.debtAmount),
    })
    .from(salesTable)
    .where(gte(salesTable.createdAt, existingShift.openedAt));

  const [updatedShift] = await db
    .update(shiftsTable)
    .set({
      status: "closed",
      closedAt: new Date(),
      closingCash: String(closingCash),
      totalSales: String(salesAgg.totalAmount ?? 0),
      totalCash: String(salesAgg.totalCash ?? 0),
      totalCard: String(salesAgg.totalCard ?? 0),
      totalDebt: String(salesAgg.totalDebt ?? 0),
      notes: notes ?? existingShift.notes,
    })
    .where(eq(shiftsTable.id, id))
    .returning();

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, updatedShift.userId));
  res.json(fmtShift(updatedShift, user));
});

export default router;
