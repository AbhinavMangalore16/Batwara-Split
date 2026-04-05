import { getAuth } from "@clerk/express";
import type { Request, Response, NextFunction } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const auth = getAuth(req);
  const clerkId = auth?.userId;

  if (!clerkId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    let user = await db.query.usersTable.findFirst({
      where: eq(usersTable.clerkId, clerkId),
    });

    if (!user) {
      const { createId } = await import("@paralleldrive/cuid2");
      const newUser = {
        id: createId(),
        clerkId,
        email: (auth as any).sessionClaims?.email ?? `${clerkId}@unknown.com`,
        name: (auth as any).sessionClaims?.name ?? null,
        imageUrl: (auth as any).sessionClaims?.imageUrl ?? null,
      };
      const [inserted] = await db.insert(usersTable).values(newUser).returning();
      user = inserted;
    }

    (req as any).user = user;
    next();
  } catch (err) {
    req.log.error({ err }, "Auth middleware error");
    res.status(500).json({ error: "Internal server error" });
  }
}
