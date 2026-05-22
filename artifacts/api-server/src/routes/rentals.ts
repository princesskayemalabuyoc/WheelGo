import { Router } from "express";
import { eq, and } from "drizzle-orm";
import { db, rentalsTable, usersTable, vehiclesTable } from "@workspace/db";
import {
  ListRentalsQueryParams,
  GetRentalParams,
  UpdateRentalParams,
  UpdateRentalBody,
} from "@workspace/api-zod";

const router = Router();

async function getRentalWithRelations(id: number) {
  const [rental] = await db.select().from(rentalsTable).where(eq(rentalsTable.id, id));
  if (!rental) return null;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, rental.userId));
  const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, rental.vehicleId));

  const { passwordHash: _, ...safeUser } = user;
  return {
    ...rental,
    totalAmount: Number(rental.totalAmount),
    user: safeUser,
    vehicle: { ...vehicle, rentalPrice: Number(vehicle.rentalPrice) },
  };
}

router.get("/rentals", async (req, res): Promise<void> => {
  const query = ListRentalsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { status, userId } = query.data;
  const conditions = [];

  if (status) conditions.push(eq(rentalsTable.status, status));
  if (userId) conditions.push(eq(rentalsTable.userId, userId));

  const rentals = await db.select().from(rentalsTable).where(
    conditions.length > 0 ? and(...conditions) : undefined
  ).orderBy(rentalsTable.createdAt);

  const withRelations = await Promise.all(rentals.map(async (r) => {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, r.userId));
    const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, r.vehicleId));
    const { passwordHash: _, ...safeUser } = user;
    return {
      ...r,
      totalAmount: Number(r.totalAmount),
      user: safeUser,
      vehicle: { ...vehicle, rentalPrice: Number(vehicle.rentalPrice) },
    };
  }));

  res.json(withRelations);
});

router.get("/rentals/:id", async (req, res): Promise<void> => {
  const params = GetRentalParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const rental = await getRentalWithRelations(params.data.id);
  if (!rental) {
    res.status(404).json({ error: "Rental not found" });
    return;
  }

  res.json(rental);
});

router.patch("/rentals/:id", async (req, res): Promise<void> => {
  const params = UpdateRentalParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateRentalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [rental] = await db.select().from(rentalsTable).where(eq(rentalsTable.id, params.data.id));
  if (!rental) {
    res.status(404).json({ error: "Rental not found" });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.status) updates.status = parsed.data.status;
  if (parsed.data.returnDate) updates.returnDate = new Date(parsed.data.returnDate);

  const [updated] = await db.update(rentalsTable).set(updates).where(eq(rentalsTable.id, params.data.id)).returning();

  if (parsed.data.status === "completed") {
    await db.update(vehiclesTable).set({ available: true }).where(eq(vehiclesTable.id, rental.vehicleId));
  }

  const result = await getRentalWithRelations(updated.id);
  res.json(result);
});

export default router;
