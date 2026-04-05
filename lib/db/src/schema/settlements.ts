import { pgTable, text, timestamp, doublePrecision, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settlementStatusEnum = pgEnum("settlement_status", ["PENDING", "COMPLETED"]);

export const settlementsTable = pgTable("settlements", {
  id: text("id").primaryKey(),
  payerId: text("payer_id").notNull(),
  payeeId: text("payee_id").notNull(),
  amount: doublePrecision("amount").notNull(),
  status: settlementStatusEnum("status").notNull().default("PENDING"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSettlementSchema = createInsertSchema(settlementsTable);
export type InsertSettlement = z.infer<typeof insertSettlementSchema>;
export type Settlement = typeof settlementsTable.$inferSelect;
