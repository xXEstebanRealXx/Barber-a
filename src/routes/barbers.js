import { Router } from "express";
import { pool } from "../db.js";

export const router = Router();

router.get("/", async (_req, res) => {
  const [rows] = await pool.query("SELECT id, name, bio, avatar_url FROM barbers ORDER BY name");
  res.json(rows);
});
