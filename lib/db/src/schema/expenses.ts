import { pgTable, text, timestamp, doublePrecision, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const splitTypeEnum = pgEnum("split_type", ["EQUAL", "EXACT", "PERCENT"]);

export const expensesTable = pgTable("expenses", {
  id: text("id").primaryKey(),
  amount: doublePrecision("amount").notNull(),
  description: text("description").notNull(),
  category: text("category"),
  payerId: text("payer_id").notNull(),
  groupId: text("group_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const splitsTable = pgTable("splits", {
  id: text("id").primaryKey(),
  expenseId: text("expense_id").notNull(),
  userId: text("user_id").notNull(),
  amount: doublePrecision("amount").notNull(),
  type: splitTypeEnum("type").notNull(),
});

export const insertExpenseSchema = createInsertSchema(expensesTable);
export const insertSplitSchema = createInsertSchema(splitsTable);
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type InsertSplit = z.infer<typeof insertSplitSchema>;
export type Expense = typeof expensesTable.$inferSelect;
export type Split = typeof splitsTable.$inferSelect;
