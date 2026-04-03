import { pgTable, text, serial, numeric, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { usersTable } from "./users";
import { z } from "zod/v4";

export const shiftStatusEnum = pgEnum("shift_status", ["open", "closed"]);

export const shiftsTable = pgTable("shifts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  openedAt: timestamp("opened_at", { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  status: shiftStatusEnum("status").notNull().default("open"),
  openingCash: numeric("opening_cash", { precision: 15, scale: 2 }).notNull().default("0"),
  closingCash: numeric("closing_cash", { precision: 15, scale: 2 }),
  totalSales: numeric("total_sales", { precision: 15, scale: 2 }).notNull().default("0"),
  totalCash: numeric("total_cash", { precision: 15, scale: 2 }).notNull().default("0"),
  totalCard: numeric("total_card", { precision: 15, scale: 2 }).notNull().default("0"),
  totalDebt: numeric("total_debt", { precision: 15, scale: 2 }).notNull().default("0"),
  salesCount: integer("sales_count").notNull().default(0),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertShiftSchema = createInsertSchema(shiftsTable).omit({
  id: true,
  createdAt: true,
  openedAt: true,
  closedAt: true,
});

export type InsertShift = z.infer<typeof insertShiftSchema>;
export type Shift = typeof shiftsTable.$inferSelect;
