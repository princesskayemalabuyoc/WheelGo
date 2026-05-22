import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, receiptsTable } from "@workspace/db";
import {
  ListReceiptsQueryParams,
  GetReceiptParams,
} from "@workspace/api-zod";

const router = Router();

const normalizeReceipt = (r: typeof receiptsTable.$inferSelect) => ({
  ...r,
  dailyRate: Number(r.dailyRate),
  totalAmount: Number(r.totalAmount),
});

router.get("/receipts", async (req, res): Promise<void> => {
  const query = ListReceiptsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { userId } = query.data;

  const receipts = userId
    ? await db.select().from(receiptsTable).where(eq(receiptsTable.userId, userId))
    : await db.select().from(receiptsTable);

  res.json(receipts.map(normalizeReceipt));
});

router.get("/receipts/:id", async (req, res): Promise<void> => {
  const params = GetReceiptParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [receipt] = await db.select().from(receiptsTable).where(eq(receiptsTable.id, params.data.id));
  if (!receipt) {
    res.status(404).json({ error: "Receipt not found" });
    return;
  }

  res.json(normalizeReceipt(receipt));
});

export default router;
