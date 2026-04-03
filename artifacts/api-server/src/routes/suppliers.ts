import { Router, type IRouter } from "express";
import { db, suppliersTable } from "@workspace/db";
import { eq, desc, ilike } from "drizzle-orm";
import { authMiddleware } from "../middlewares/auth";

const router: IRouter = Router();

function fmt(s: typeof suppliersTable.$inferSelect) {
  return {
    id: s.id,
    name: s.name,
    phone: s.phone,
    address: s.address,
    contactPerson: s.contactPerson,
    totalDebt: Number(s.totalDebt),
    notes: s.notes,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}

router.get("/suppliers", authMiddleware, async (req, res): Promise<void> => {
  const search = req.query.search as string | undefined;

  let query = db.select().from(suppliersTable).$dynamic();
  if (search) {
    query = query.where(ilike(suppliersTable.name, `%${search}%`));
  }
  const suppliers = await query.orderBy(desc(suppliersTable.createdAt));
  res.json(suppliers.map(fmt));
});

router.get("/suppliers/:id", authMiddleware, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [s] = await db.select().from(suppliersTable).where(eq(suppliersTable.id, id));
  if (!s) { res.status(404).json({ error: "Supplier not found" }); return; }
  res.json(fmt(s));
});

router.post("/suppliers", authMiddleware, async (req, res): Promise<void> => {
  const { name, phone, address, contactPerson, totalDebt, notes } = req.body ?? {};
  if (!name || typeof name !== "string") {
    res.status(400).json({ error: "name is required" });
    return;
  }

  const [s] = await db
    .insert(suppliersTable)
    .values({ name, phone, address, contactPerson, totalDebt: String(totalDebt ?? 0), notes })
    .returning();
  res.status(201).json(fmt(s));
});

router.put("/suppliers/:id", authMiddleware, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { name, phone, address, contactPerson, totalDebt, notes } = req.body ?? {};
  const updateData: Record<string, unknown> = {};
  if (name !== undefined) updateData.name = name;
  if (phone !== undefined) updateData.phone = phone;
  if (address !== undefined) updateData.address = address;
  if (contactPerson !== undefined) updateData.contactPerson = contactPerson;
  if (totalDebt !== undefined) updateData.totalDebt = String(totalDebt);
  if (notes !== undefined) updateData.notes = notes;

  const [s] = await db.update(suppliersTable).set(updateData).where(eq(suppliersTable.id, id)).returning();
  if (!s) { res.status(404).json({ error: "Supplier not found" }); return; }
  res.json(fmt(s));
});

router.delete("/suppliers/:id", authMiddleware, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [s] = await db.delete(suppliersTable).where(eq(suppliersTable.id, id)).returning();
  if (!s) { res.status(404).json({ error: "Supplier not found" }); return; }
  res.sendStatus(204);
});

export default router;
