import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { z } from "zod";

const router = Router();

const upiLinkBody = z.object({
  upiId: z.string().min(1),
  name: z.string().min(1),
  amount: z.number().positive(),
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const parsed = upiLinkBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const { upiId, name, amount } = parsed.data;
    const encodedName = encodeURIComponent(name);
    const link = `upi://pay?pa=${upiId}&pn=${encodedName}&am=${amount.toFixed(2)}&cu=INR`;

    res.json({ link, upiId, amount });
  } catch (err) {
    req.log.error({ err }, "Failed to generate UPI link");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
