import { pgTable, text, serial, integer, numeric, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { customersTable } from "./customers";
import { usersTable } from "./users";
import { productsTable } from "./products";

export const saleStatusEnum = pgEnum("sale_status", ["pending", "prepared", "delivered", "returned", "cancelled"]);
export const paymentTypeEnum = pgEnum("payment_type", ["cash", "card", "debt", "mixed"]);

export const salesTable = pgTable("sales", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  customerId: integer("customer_id").references(() => customersTable.id),
  cashierId: integer("cashier_id").references(() => usersTable.id),
  status: saleStatusEnum("status").notNull().default("pending"),
  paymentType: paymentTypeEnum("payment_type").notNull().default("cash"),
  cashAmount: numeric("cash_amount", { precision: 15, scale: 2 }).notNull().default("0"),
  cardAmount: numeric("card_amount", { precision: 15, scale: 2 }).notNull().default("0"),
  debtAmount: numeric("debt_amount", { precision: 15, scale: 2 }).notNull().default("0"),
  totalAmount: numeric("total_amount", { precision: 15, scale: 2 }).notNull().default("0"),
  totalDiscount: numeric("total_discount", { precision: 15, scale: 2 }).notNull().default("0"),
  totalProfit: numeric("total_profit", { precision: 15, scale: 2 }).notNull().default("0"),
  isDelivery: boolean("is_delivery").notNull().default(false),
  customerAddress: text("customer_address"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const saleItemsTable = pgTable("sale_items", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").notNull().references(() => salesTable.id),
  productId: integer("product_id").notNull().references(() => productsTable.id),
  quantity: integer("quantity").notNull(),
  salePrice: numeric("sale_price", { precision: 15, scale: 2 }).notNull(),
  costPrice: numeric("cost_price", { precision: 15, scale: 2 }).notNull().default("0"),
  discount: numeric("discount", { precision: 15, scale: 2 }).notNull().default("0"),
  totalAmount: numeric("total_amount", { precision: 15, scale: 2 }).notNull(),
  profit: numeric("profit", { precision: 15, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSaleSchema = createInsertSchema(salesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSaleItemSchema = createInsertSchema(saleItemsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertSale = z.infer<typeof insertSaleSchema>;
export type Sale = typeof salesTable.$inferSelect;
export type InsertSaleItem = z.infer<typeof insertSaleItemSchema>;
export type SaleItem = typeof saleItemsTable.$inferSelect;
