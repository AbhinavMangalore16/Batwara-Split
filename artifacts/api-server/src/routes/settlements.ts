import { Router } from "express";
import { db } from "@workspace/db";
import { settlementsTable, usersTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { z } from "zod";
import { createId } from "@paralleldrive/cuid2";

const router = Router();

const createSettlementBody = z.object({
  payeeId: z.string(),
  amount: z.number().positive(),
  groupId: z.string().optional(),
});

async function getSettlementWithUsers(settlementId: string) {
  const settlement = await db.query.settlementsTable.findFirst({
    where: eq(settlementsTable.id, settlementId),
  });
  if (!settlement) return null;

  const payer = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, settlement.payerId),
  });
  const payee = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, settlement.payeeId),
  });

  return { ...settlement, payer, payee };
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const settlements = await db
      .select()
      .from(settlementsTable)
      .where(
        or(
          eq(settlementsTable.payerId, user.id),
          eq(settlementsTable.payeeId, user.id)
        )
      )
      .orderBy(settlementsTable.createdAt);

    const withUsers = await Promise.all(
      settlements.map((s) => getSettlementWithUsers(s.id))
    );
    res.json(withUsers.filter(Boolean));
  } catch (err) {
    req.log.error({ err }, "Failed to list settlements");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const parsed = createSettlementBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const [settlement] = await db
      .insert(settlementsTable)
      .values({
        id: createId(),
        payerId: user.id,
        payeeId: parsed.data.payeeId,
        amount: parsed.data.amount,
        status: "PENDING",
      })
      .returning();

    const withUsers = await getSettlementWithUsers(settlement.id);
    res.status(201).json(withUsers);
  } catch (err) {
    req.log.error({ err }, "Failed to create settlement");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:settlementId/complete", requireAuth, async (req, res) => {
  try {
    await db
      .update(settlementsTable)
      .set({ status: "COMPLETED" })
      .where(eq(settlementsTable.id, req.params.settlementId));

    const settlement = await getSettlementWithUsers(req.params.settlementId);
    res.json(settlement);
  } catch (err) {
    req.log.error({ err }, "Failed to complete settlement");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
