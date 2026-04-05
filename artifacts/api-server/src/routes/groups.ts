import { Router } from "express";
import { db } from "@workspace/db";
import { groupsTable, groupMembersTable, usersTable, expensesTable, splitsTable } from "@workspace/db";
import { eq, and, inArray, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { simplifyDebts } from "../services/debts";
import { z } from "zod";
import { createId } from "@paralleldrive/cuid2";

const router = Router();

const createGroupBody = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  type: z.enum(["TRIP", "HOME", "EVENT"]),
});

const updateGroupBody = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  type: z.enum(["TRIP", "HOME", "EVENT"]).optional(),
});

const addMemberBody = z.object({
  email: z.string().email(),
});

async function getGroupWithMembers(groupId: string) {
  const group = await db.query.groupsTable.findFirst({
    where: eq(groupsTable.id, groupId),
  });
  if (!group) return null;

  const members = await db
    .select({
      id: groupMembersTable.id,
      userId: groupMembersTable.userId,
      groupId: groupMembersTable.groupId,
      role: groupMembersTable.role,
      user: usersTable,
    })
    .from(groupMembersTable)
    .innerJoin(usersTable, eq(groupMembersTable.userId, usersTable.id))
    .where(eq(groupMembersTable.groupId, groupId));

  const expenses = await db
    .select({ amount: expensesTable.amount })
    .from(expensesTable)
    .where(eq(expensesTable.groupId, groupId));

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  return { ...group, members, totalExpenses, memberCount: members.length };
}

router.get("/", requireAuth, async (req, res) => {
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

    const groups = await Promise.all(groupIds.map((id) => getGroupWithMembers(id)));
    res.json(groups.filter(Boolean));
  } catch (err) {
    req.log.error({ err }, "Failed to list groups");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const parsed = createGroupBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const groupId = createId();
    const [group] = await db
      .insert(groupsTable)
      .values({ id: groupId, ...parsed.data })
      .returning();

    await db.insert(groupMembersTable).values({
      id: createId(),
      userId: user.id,
      groupId: group.id,
      role: "ADMIN",
    });

    const groupWithMembers = await getGroupWithMembers(group.id);
    res.status(201).json(groupWithMembers);
  } catch (err) {
    req.log.error({ err }, "Failed to create group");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:groupId", requireAuth, async (req, res) => {
  try {
    const group = await getGroupWithMembers(req.params.groupId);
    if (!group) {
      res.status(404).json({ error: "Group not found" });
      return;
    }
    res.json(group);
  } catch (err) {
    req.log.error({ err }, "Failed to get group");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:groupId", requireAuth, async (req, res) => {
  try {
    const parsed = updateGroupBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }
    await db
      .update(groupsTable)
      .set(parsed.data)
      .where(eq(groupsTable.id, req.params.groupId));
    const group = await getGroupWithMembers(req.params.groupId);
    res.json(group);
  } catch (err) {
    req.log.error({ err }, "Failed to update group");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:groupId", requireAuth, async (req, res) => {
  try {
    await db.delete(groupMembersTable).where(eq(groupMembersTable.groupId, req.params.groupId));
    await db.delete(groupsTable).where(eq(groupsTable.id, req.params.groupId));
    res.json({ success: true, message: "Group deleted" });
  } catch (err) {
    req.log.error({ err }, "Failed to delete group");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:groupId/members", requireAuth, async (req, res) => {
  try {
    const parsed = addMemberBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const targetUser = await db.query.usersTable.findFirst({
      where: eq(usersTable.email, parsed.data.email),
    });

    if (!targetUser) {
      res.status(404).json({ error: "User not found. They need to sign up first." });
      return;
    }

    const existing = await db.query.groupMembersTable.findFirst({
      where: and(
        eq(groupMembersTable.userId, targetUser.id),
        eq(groupMembersTable.groupId, req.params.groupId)
      ),
    });

    if (existing) {
      res.status(409).json({ error: "User already in group" });
      return;
    }

    const [member] = await db
      .insert(groupMembersTable)
      .values({
        id: createId(),
        userId: targetUser.id,
        groupId: req.params.groupId,
        role: "MEMBER",
      })
      .returning();

    res.status(201).json({ ...member, user: targetUser });
  } catch (err) {
    req.log.error({ err }, "Failed to add member");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:groupId/members/:userId", requireAuth, async (req, res) => {
  try {
    await db
      .delete(groupMembersTable)
      .where(
        and(
          eq(groupMembersTable.userId, req.params.userId),
          eq(groupMembersTable.groupId, req.params.groupId)
        )
      );
    res.json({ success: true, message: "Member removed" });
  } catch (err) {
    req.log.error({ err }, "Failed to remove member");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:groupId/balances", requireAuth, async (req, res) => {
  try {
    const { groupId } = req.params;

    const members = await db
      .select({ userId: groupMembersTable.userId })
      .from(groupMembersTable)
      .where(eq(groupMembersTable.groupId, groupId));

    const memberIds = members.map((m) => m.userId);
    if (memberIds.length === 0) {
      res.json([]);
      return;
    }

    const expenses = await db
      .select()
      .from(expensesTable)
      .where(eq(expensesTable.groupId, groupId));

    const expenseIds = expenses.map((e) => e.id);
    const splits = expenseIds.length > 0
      ? await db.select().from(splitsTable).where(inArray(splitsTable.expenseId, expenseIds))
      : [];

    const netBalance = new Map<string, number>();
    for (const memberId of memberIds) {
      netBalance.set(memberId, 0);
    }

    for (const expense of expenses) {
      const current = netBalance.get(expense.payerId) ?? 0;
      netBalance.set(expense.payerId, current + expense.amount);
    }

    for (const split of splits) {
      const current = netBalance.get(split.userId) ?? 0;
      netBalance.set(split.userId, current - split.amount);
    }

    const simplifiedDebts = simplifyDebts(netBalance);

    const userIds = new Set([
      ...simplifiedDebts.map((d) => d.fromUserId),
      ...simplifiedDebts.map((d) => d.toUserId),
    ]);

    const users = userIds.size > 0
      ? await db.select().from(usersTable).where(inArray(usersTable.id, [...userIds]))
      : [];

    const userMap = new Map(users.map((u) => [u.id, u]));

    const result = simplifiedDebts.map((debt) => ({
      ...debt,
      fromUser: userMap.get(debt.fromUserId),
      toUser: userMap.get(debt.toUserId),
    }));

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to compute balances");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
