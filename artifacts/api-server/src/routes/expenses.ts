import { Router } from "express";
import { db } from "@workspace/db";
import { expensesTable, splitsTable, usersTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { z } from "zod";
import { createId } from "@paralleldrive/cuid2";

const router = Router();

const createExpenseBody = z.object({
  amount: z.number().positive(),
  description: z.string().min(1),
  category: z.string().optional(),
  splitType: z.enum(["EQUAL", "EXACT", "PERCENT"]),
  splits: z.array(
    z.object({
      userId: z.string(),
      value: z.number(),
    })
  ).min(1),
});

async function getExpenseWithSplits(expenseId: string) {
  const expense = await db.query.expensesTable.findFirst({
    where: eq(expensesTable.id, expenseId),
  });
  if (!expense) return null;

  const payer = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, expense.payerId),
  });

  const splits = await db
    .select({
      id: splitsTable.id,
      expenseId: splitsTable.expenseId,
      userId: splitsTable.userId,
      amount: splitsTable.amount,
      type: splitsTable.type,
      user: usersTable,
    })
    .from(splitsTable)
    .innerJoin(usersTable, eq(splitsTable.userId, usersTable.id))
    .where(eq(splitsTable.expenseId, expenseId));

  return { ...expense, payer, splits };
}

// Group-scoped expense list
const groupRouter = Router({ mergeParams: true });

groupRouter.get("/", requireAuth, async (req, res) => {
  try {
    const { groupId } = req.params as { groupId: string };
    const expenses = await db
      .select()
      .from(expensesTable)
      .where(eq(expensesTable.groupId, groupId))
      .orderBy(expensesTable.createdAt);

    const expensesWithSplits = await Promise.all(
      expenses.map((e) => getExpenseWithSplits(e.id))
    );
    res.json(expensesWithSplits.filter(Boolean));
  } catch (err) {
    req.log.error({ err }, "Failed to list expenses");
    res.status(500).json({ error: "Internal server error" });
  }
});

groupRouter.post("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const { groupId } = req.params as { groupId: string };
    const parsed = createExpenseBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body", details: parsed.error.flatten() });
      return;
    }

    const { amount, description, category, splitType, splits } = parsed.data;

    let splitAmounts: { userId: string; amount: number }[];

    if (splitType === "EQUAL") {
      const perPerson = Math.round((amount / splits.length) * 100) / 100;
      splitAmounts = splits.map((s) => ({ userId: s.userId, amount: perPerson }));
    } else if (splitType === "EXACT") {
      splitAmounts = splits.map((s) => ({ userId: s.userId, amount: s.value }));
    } else {
      // PERCENT
      splitAmounts = splits.map((s) => ({
        userId: s.userId,
        amount: Math.round((amount * s.value) / 100 * 100) / 100,
      }));
    }

    const expenseId = createId();
    const [expense] = await db
      .insert(expensesTable)
      .values({
        id: expenseId,
        amount,
        description,
        category,
        payerId: user.id,
        groupId,
      })
      .returning();

    await db.insert(splitsTable).values(
      splitAmounts.map((s) => ({
        id: createId(),
        expenseId: expense.id,
        userId: s.userId,
        amount: s.amount,
        type: splitType,
      }))
    );

    const expenseWithSplits = await getExpenseWithSplits(expense.id);
    res.status(201).json(expenseWithSplits);
  } catch (err) {
    req.log.error({ err }, "Failed to create expense");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Individual expense routes
router.get("/:expenseId", requireAuth, async (req, res) => {
  try {
    const expense = await getExpenseWithSplits(req.params.expenseId);
    if (!expense) {
      res.status(404).json({ error: "Expense not found" });
      return;
    }
    res.json(expense);
  } catch (err) {
    req.log.error({ err }, "Failed to get expense");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:expenseId", requireAuth, async (req, res) => {
  try {
    await db.delete(splitsTable).where(eq(splitsTable.expenseId, req.params.expenseId));
    await db.delete(expensesTable).where(eq(expensesTable.id, req.params.expenseId));
    res.json({ success: true, message: "Expense deleted" });
  } catch (err) {
    req.log.error({ err }, "Failed to delete expense");
    res.status(500).json({ error: "Internal server error" });
  }
});

export { groupRouter };
export default router;
