import { Router } from "express";
import { eq, and, gte, lte, ilike, or } from "drizzle-orm";
import { db, vehiclesTable } from "@workspace/db";
import {
  CreateVehicleBody,
  UpdateVehicleBody,
  GetVehicleParams,
  UpdateVehicleParams,
  DeleteVehicleParams,
  ListVehiclesQueryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/vehicles", async (req, res): Promise<void> => {
  const query = ListVehiclesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { category, available, search, minPrice, maxPrice } = query.data;

  const conditions = [];

  if (category) {
    conditions.push(eq(vehiclesTable.category, category));
  }
  if (available !== undefined) {
    conditions.push(eq(vehiclesTable.available, available));
  }
  if (search) {
    conditions.push(
      or(
        ilike(vehiclesTable.name, `%${search}%`),
        ilike(vehiclesTable.brand, `%${search}%`),
        ilike(vehiclesTable.model, `%${search}%`),
      )
    );
  }
  if (minPrice !== undefined) {
    conditions.push(gte(vehiclesTable.rentalPrice, String(minPrice)));
  }
  if (maxPrice !== undefined) {
    conditions.push(lte(vehiclesTable.rentalPrice, String(maxPrice)));
  }

  const vehicles = await db.select().from(vehiclesTable).where(
    conditions.length > 0 ? and(...conditions) : undefined
  );

  const normalized = vehicles.map(v => ({
    ...v,
    rentalPrice: Number(v.rentalPrice),
  }));

  res.json(normalized);
});

router.post("/vehicles", async (req, res): Promise<void> => {
  const parsed = CreateVehicleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [vehicle] = await db.insert(vehiclesTable).values({
    ...parsed.data,
    rentalPrice: String(parsed.data.rentalPrice),
  }).returning();

  res.status(201).json({ ...vehicle, rentalPrice: Number(vehicle.rentalPrice) });
});

router.get("/vehicles/:id", async (req, res): Promise<void> => {
  const params = GetVehicleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [vehicle] = await db.select().from(vehiclesTable).where(eq(vehiclesTable.id, params.data.id));
  if (!vehicle) {
    res.status(404).json({ error: "Vehicle not found" });
    return;
  }

  res.json({ ...vehicle, rentalPrice: Number(vehicle.rentalPrice) });
});

router.patch("/vehicles/:id", async (req, res): Promise<void> => {
  const params = UpdateVehicleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateVehicleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updates: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.rentalPrice !== undefined) {
    updates.rentalPrice = String(parsed.data.rentalPrice);
  }

  const [vehicle] = await db.update(vehiclesTable).set(updates).where(eq(vehiclesTable.id, params.data.id)).returning();
  if (!vehicle) {
    res.status(404).json({ error: "Vehicle not found" });
    return;
  }

  res.json({ ...vehicle, rentalPrice: Number(vehicle.rentalPrice) });
});

router.delete("/vehicles/:id", async (req, res): Promise<void> => {
  const params = DeleteVehicleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [vehicle] = await db.delete(vehiclesTable).where(eq(vehiclesTable.id, params.data.id)).returning();
  if (!vehicle) {
    res.status(404).json({ error: "Vehicle not found" });
    return;
  }

  res.json({ success: true, message: "Vehicle deleted" });
});

export default router;
