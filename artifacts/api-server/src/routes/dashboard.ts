import { Router } from "express";
import { db } from "@workspace/db";
import {
  groupsTable,
  groupMembersTable,
  expensesTable,
  splitsTable,
  settlementsTable,
  usersTable,
} from "@workspace/db";
import { eq, and, or, inArray, gte } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/summary", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;

    // Groups the user is in
    const memberships = await db
      .select({ groupId: groupMembersTable.groupId })
      .from(groupMembersTable)
      .where(eq(groupMembersTable.userId, user.id));
    const groupIds = memberships.map((m) => m.groupId);
    const groupCount = groupIds.length;

    // Pending settlements
    const pendingSettlements = await db
      .select()
      .from(settlementsTable)
      .where(
        and(
          or(
            eq(settlementsTable.payerId, user.id),
            eq(settlementsTable.payeeId, user.id)
          ),
          eq(settlementsTable.status, "PENDING")
        )
      );

    // Expenses this month
    const firstOfMonth = new Date();
    firstOfMonth.setDate(1);
    firstOfMonth.setHours(0, 0, 0, 0);

    let totalExpensesThisMonth = 0;
    if (groupIds.length > 0) {
      const expenses = await db
        .select({ amount: expensesTable.amount })
        .from(expensesTable)
        .where(
          and(
            inArray(expensesTable.groupId, groupIds),
            gte(expensesTable.createdAt, firstOfMonth)
          )
        );
      totalExpensesThisMonth = expenses.reduce((sum, e) => sum + e.amount, 0);
    }

    // Calculate net balances
    let totalOwed = 0; // others owe user
    let totalOwing = 0; // user owes others

    if (groupIds.length > 0) {
      const allExpenses = await db
        .select()
        .from(expensesTable)
        .where(inArray(expensesTable.groupId, groupIds));

      const expenseIds = allExpenses.map((e) => e.id);
      const allSplits = expenseIds.length > 0
        ? await db.select().from(splitsTable).where(inArray(splitsTable.expenseId, expenseIds))
        : [];

      for (const expense of allExpenses) {
        if (expense.payerId === user.id) {
          totalOwed += expense.amount;
        }
      }

      for (const split of allSplits) {
        if (split.userId === user.id) {
          totalOwing += split.amount;
        }
      }
    }

    const netBalance = Math.round((totalOwed - totalOwing) * 100) / 100;

    res.json({
      totalOwed: Math.round(totalOwed * 100) / 100,
      totalOwing: Math.round(totalOwing * 100) / 100,
      netBalance,
      groupCount,
      pendingSettlements: pendingSettlements.length,
      totalExpensesThisMonth: Math.round(totalExpensesThisMonth * 100) / 100,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard summary");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/activity", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;

    const memberships = await db
      .select({ groupId: groupMembersTable.groupId })
      .from(groupMembersTable)
      .where(eq(groupMembersTable.userId, user.id));
    const groupIds = memberships.map((m) => m.groupId);

    const activities: any[] = [];

    if (groupIds.length > 0) {
      const expenses = await db
        .select()
        .from(expensesTable)
        .where(inArray(expensesTable.groupId, groupIds))
        .orderBy(expensesTable.createdAt)
        .limit(20);

      const groups = await db
        .select()
        .from(groupsTable)
        .where(inArray(groupsTable.id, groupIds));
      const groupMap = new Map(groups.map((g) => [g.id, g]));

      const payerIds = [...new Set(expenses.map((e) => e.payerId))];
      const payers = payerIds.length > 0
        ? await db.select().from(usersTable).where(inArray(usersTable.id, payerIds))
        : [];
      const payerMap = new Map(payers.map((p) => [p.id, p]));

      for (const expense of expenses) {
        const group = groupMap.get(expense.groupId);
        const payer = payerMap.get(expense.payerId);
        activities.push({
          id: expense.id,
          type: "EXPENSE_CREATED",
          description: `${payer?.name ?? "Someone"} added "${expense.description}"`,
          amount: expense.amount,
          createdAt: expense.createdAt,
          groupId: expense.groupId,
          groupName: group?.name ?? null,
          actorName: payer?.name ?? null,
        });
      }
    }

    const settlements = await db
      .select()
      .from(settlementsTable)
      .where(
        or(
          eq(settlementsTable.payerId, user.id),
          eq(settlementsTable.payeeId, user.id)
        )
      )
      .limit(10);

    const settlementUserIds = [
      ...new Set([
        ...settlements.map((s) => s.payerId),
        ...settlements.map((s) => s.payeeId),
      ]),
    ];
    const settlementUsers = settlementUserIds.length > 0
      ? await db.select().from(usersTable).where(inArray(usersTable.id, settlementUserIds))
      : [];
    const userMap = new Map(settlementUsers.map((u) => [u.id, u]));

    for (const settlement of settlements) {
      const payer = userMap.get(settlement.payerId);
      const payee = userMap.get(settlement.payeeId);
      activities.push({
        id: settlement.id,
        type: settlement.status === "COMPLETED" ? "SETTLEMENT_COMPLETED" : "SETTLEMENT_CREATED",
        description: `${payer?.name ?? "Someone"} paid ${payee?.name ?? "someone"} ₹${settlement.amount}`,
        amount: settlement.amount,
        createdAt: settlement.createdAt,
        groupId: null,
        groupName: null,
        actorName: payer?.name ?? null,
      });
    }

    activities.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(activities.slice(0, 20));
  } catch (err) {
    req.log.error({ err }, "Failed to get activity");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/spending-by-category", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;

    const memberships = await db
      .select({ groupId: groupMembersTable.groupId })
      .from(groupMembersTable)
      .where(eq(groupMembersTable.userId, user.id));
    const groupIds = memberships.map((m) => m.groupId);

    if (groupIds.length === 0) {
      res.json([]);
      return;
    }

    const expenses = await db
      .select({ amount: expensesTable.amount, category: expensesTable.category })
      .from(expensesTable)
      .where(inArray(expensesTable.groupId, groupIds));

    const categoryMap = new Map<string, { total: number; count: number }>();
    let grandTotal = 0;

    for (const expense of expenses) {
      const cat = expense.category ?? "Other";
      const existing = categoryMap.get(cat) ?? { total: 0, count: 0 };
      existing.total += expense.amount;
      existing.count += 1;
      categoryMap.set(cat, existing);
      grandTotal += expense.amount;
    }

    const result = [...categoryMap.entries()]
      .map(([category, { total, count }]) => ({
        category,
        total: Math.round(total * 100) / 100,
        percentage: grandTotal > 0 ? Math.round((total / grandTotal) * 10000) / 100 : 0,
        count,
      }))
      .sort((a, b) => b.total - a.total);

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to get spending by category");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
