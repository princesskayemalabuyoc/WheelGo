import { Router } from "express";
import { eq, and } from "drizzle-orm";
import { db, bookingsTable, vehiclesTable, usersTable, rentalsTable, receiptsTable } from "@workspace/db";
import {
  CreateBookingBody,
  UpdateBookingBody,
  GetBookingParams,
  UpdateBookingParams,
  CancelBookingParams,
  ListBookingsQueryParams,
} from "@workspace/api-zod";
import { differenceInDays } from "../lib/date-utils";

const router = Router();

async function getBookingWithRelations(id: number) {
  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
  if (!booking) return null;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, booking.userId));
  const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, booking.vehicleId));

  const { passwordHash: _, ...safeUser } = user;

  return {
    ...booking,
    totalAmount: Number(booking.totalAmount),
    user: safeUser,
    vehicle: { ...vehicle, rentalPrice: Number(vehicle.rentalPrice) },
  };
}

router.get("/bookings", async (req, res): Promise<void> => {
  const query = ListBookingsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { status, userId, vehicleId } = query.data;
  const conditions = [];

  if (status) conditions.push(eq(bookingsTable.status, status));
  if (userId) conditions.push(eq(bookingsTable.userId, userId));
  if (vehicleId) conditions.push(eq(bookingsTable.vehicleId, vehicleId));

  const bookings = await db.select().from(bookingsTable).where(
    conditions.length > 0 ? and(...conditions) : undefined
  ).orderBy(bookingsTable.createdAt);

  const withRelations = await Promise.all(bookings.map(async (b) => {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, b.userId));
    const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, b.vehicleId));
    const { passwordHash: _, ...safeUser } = user;
    return {
      ...b,
      totalAmount: Number(b.totalAmount),
      user: safeUser,
      vehicle: { ...vehicle, rentalPrice: Number(vehicle.rentalPrice) },
    };
  }));

  res.json(withRelations);
});

router.post("/bookings", async (req, res): Promise<void> => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = CreateBookingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { vehicleId, pickupDate, returnDate, notes } = parsed.data;

  const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, vehicleId));
  if (!vehicle) {
    res.status(404).json({ error: "Vehicle not found" });
    return;
  }

  if (!vehicle.available) {
    res.status(409).json({ error: "Vehicle is not available for booking" });
    return;
  }

  const pickup = new Date(pickupDate);
  const returnD = new Date(returnDate);
  const days = Math.max(1, differenceInDays(returnD, pickup));
  const totalAmount = days * Number(vehicle.rentalPrice);

  const [booking] = await db.insert(bookingsTable).values({
    userId,
    vehicleId,
    pickupDate: pickup,
    returnDate: returnD,
    totalAmount: String(totalAmount),
    status: "pending",
    notes: notes ?? null,
  }).returning();

  const result = await getBookingWithRelations(booking.id);
  res.status(201).json(result);
});

router.get("/bookings/:id", async (req, res): Promise<void> => {
  const params = GetBookingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const booking = await getBookingWithRelations(params.data.id);
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  res.json(booking);
});

router.patch("/bookings/:id", async (req, res): Promise<void> => {
  const params = UpdateBookingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateBookingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, params.data.id));
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  const [updated] = await db.update(bookingsTable)
    .set({ status: parsed.data.status, notes: parsed.data.notes ?? booking.notes })
    .where(eq(bookingsTable.id, params.data.id))
    .returning();

  if (parsed.data.status === "approved") {
    await db.update(vehiclesTable).set({ available: false }).where(eq(vehiclesTable.id, booking.vehicleId));

    const [rental] = await db.insert(rentalsTable).values({
      bookingId: booking.id,
      userId: booking.userId,
      vehicleId: booking.vehicleId,
      status: "active",
      startDate: booking.pickupDate,
      dueDate: booking.returnDate,
      totalAmount: booking.totalAmount,
    }).returning();

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, booking.userId));
    const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, booking.vehicleId));

    const days = Math.max(1, differenceInDays(booking.returnDate, booking.pickupDate));
    const receiptNum = `RCP-${Date.now()}-${booking.id}`;

    await db.insert(receiptsTable).values({
      receiptNumber: receiptNum,
      bookingId: booking.id,
      userId: booking.userId,
      vehicleId: booking.vehicleId,
      userName: user.name,
      userEmail: user.email,
      vehicleName: vehicle.name,
      vehiclePlate: vehicle.plateNumber,
      rentalDays: days,
      dailyRate: vehicle.rentalPrice,
      totalAmount: booking.totalAmount,
      pickupDate: booking.pickupDate,
      returnDate: booking.returnDate,
    });
  }

  if (parsed.data.status === "rejected" || parsed.data.status === "completed") {
    await db.update(vehiclesTable).set({ available: true }).where(eq(vehiclesTable.id, booking.vehicleId));
  }

  const result = await getBookingWithRelations(updated.id);
  res.json(result);
});

router.post("/bookings/:id/cancel", async (req, res): Promise<void> => {
  const params = CancelBookingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, params.data.id));
  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  const [updated] = await db.update(bookingsTable)
    .set({ status: "cancelled" })
    .where(eq(bookingsTable.id, params.data.id))
    .returning();

  if (booking.status === "approved") {
    await db.update(vehiclesTable).set({ available: true }).where(eq(vehiclesTable.id, booking.vehicleId));
  }

  const result = await getBookingWithRelations(updated.id);
  res.json(result);
});

export default router;
