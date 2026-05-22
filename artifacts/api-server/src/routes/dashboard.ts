import { Router } from "express";
import { eq, count, sum } from "drizzle-orm";
import { db, vehiclesTable, bookingsTable, rentalsTable, usersTable, receiptsTable } from "@workspace/db";
import { GetRevenueDataQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const [totalVehiclesRow] = await db.select({ count: count() }).from(vehiclesTable);
  const [availableVehiclesRow] = await db.select({ count: count() }).from(vehiclesTable).where(eq(vehiclesTable.available, true));
  const [activeRentalsRow] = await db.select({ count: count() }).from(rentalsTable).where(eq(rentalsTable.status, "active"));
  const [totalBookingsRow] = await db.select({ count: count() }).from(bookingsTable);
  const [pendingBookingsRow] = await db.select({ count: count() }).from(bookingsTable).where(eq(bookingsTable.status, "pending"));
  const [overdueRentalsRow] = await db.select({ count: count() }).from(rentalsTable).where(eq(rentalsTable.status, "overdue"));
  const [totalUsersRow] = await db.select({ count: count() }).from(usersTable).where(eq(usersTable.role, "renter"));
  const [revenueRow] = await db.select({ total: sum(receiptsTable.totalAmount) }).from(receiptsTable);

  res.json({
    totalVehicles: totalVehiclesRow.count,
    availableVehicles: availableVehiclesRow.count,
    activeRentals: activeRentalsRow.count,
    totalBookings: totalBookingsRow.count,
    totalUsers: totalUsersRow.count,
    totalRevenue: Number(revenueRow?.total ?? 0),
    pendingBookings: pendingBookingsRow.count,
    overdueRentals: overdueRentalsRow.count,
  });
});

router.get("/dashboard/revenue", async (req, res): Promise<void> => {
  const query = GetRevenueDataQueryParams.safeParse(req.query);
  const period = query.success ? (query.data.period ?? "month") : "month";

  const receipts = await db.select().from(receiptsTable);

  const now = new Date();
  const points: Array<{ label: string; revenue: number; bookings: number }> = [];

  if (period === "week") {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString("en-US", { weekday: "short" });
      const dayReceipts = receipts.filter(r => {
        const issued = new Date(r.issuedAt);
        return issued.toDateString() === d.toDateString();
      });
      points.push({
        label,
        revenue: dayReceipts.reduce((s, r) => s + Number(r.totalAmount), 0),
        bookings: dayReceipts.length,
      });
    }
  } else if (period === "month") {
    for (let i = 29; i >= 0; i -= 3) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const periodReceipts = receipts.filter(r => {
        const issued = new Date(r.issuedAt);
        const diff = Math.abs(issued.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
        return diff <= 1.5;
      });
      points.push({
        label,
        revenue: periodReceipts.reduce((s, r) => s + Number(r.totalAmount), 0),
        bookings: periodReceipts.length,
      });
    }
  } else {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now);
      d.setMonth(d.getMonth() - i);
      const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
      const monthReceipts = receipts.filter(r => {
        const issued = new Date(r.issuedAt);
        return issued.getMonth() === d.getMonth() && issued.getFullYear() === d.getFullYear();
      });
      points.push({
        label,
        revenue: monthReceipts.reduce((s, r) => s + Number(r.totalAmount), 0),
        bookings: monthReceipts.length,
      });
    }
  }

  res.json(points);
});

router.get("/dashboard/recent-activity", async (_req, res): Promise<void> => {
  const bookings = await db.select().from(bookingsTable).orderBy(bookingsTable.createdAt);
  const rentals = await db.select().from(rentalsTable).orderBy(rentalsTable.createdAt);
  const users = await db.select().from(usersTable).orderBy(usersTable.createdAt);

  const activities: Array<{
    id: number;
    type: string;
    action: string;
    description: string;
    timestamp: Date;
    userId: number | null;
    userName: string | null;
  }> = [];

  for (const b of bookings.slice(-10)) {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, b.userId));
    activities.push({
      id: b.id,
      type: "booking",
      action: `Booking ${b.status}`,
      description: `Booking #${b.id} is ${b.status}`,
      timestamp: b.createdAt,
      userId: b.userId,
      userName: user?.name ?? null,
    });
  }

  for (const r of rentals.slice(-5)) {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, r.userId));
    activities.push({
      id: r.id + 10000,
      type: "rental",
      action: `Rental ${r.status}`,
      description: `Rental #${r.id} is ${r.status}`,
      timestamp: r.createdAt,
      userId: r.userId,
      userName: user?.name ?? null,
    });
  }

  for (const u of users.slice(-3)) {
    activities.push({
      id: u.id + 20000,
      type: "user",
      action: "New user registered",
      description: `${u.name} joined as ${u.role}`,
      timestamp: u.createdAt,
      userId: u.id,
      userName: u.name,
    });
  }

  activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  res.json(activities.slice(0, 20));
});

router.get("/dashboard/vehicle-stats", async (_req, res): Promise<void> => {
  const vehicles = await db.select().from(vehiclesTable);
  const receipts = await db.select().from(receiptsTable);

  const categories = [...new Set(vehicles.map(v => v.category))];

  const stats = categories.map(category => {
    const categoryVehicles = vehicles.filter(v => v.category === category);
    const vehicleIds = new Set(categoryVehicles.map(v => v.id));
    const categoryReceipts = receipts.filter(r => vehicleIds.has(r.vehicleId));

    return {
      category,
      count: categoryVehicles.length,
      available: categoryVehicles.filter(v => v.available).length,
      revenue: categoryReceipts.reduce((s, r) => s + Number(r.totalAmount), 0),
    };
  });

  res.json(stats);
});

export default router;
