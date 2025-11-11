import { Router } from "express";
import { pool } from "../db.js";

export const router = Router();

router.get("/", async (_req, res) => {
  const [rows] = await pool.query("SELECT id, name, duration_min, price_cents FROM services ORDER BY price_cents");
  res.json(rows);
});
