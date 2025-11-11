import { Router } from "express";
import { pool } from "../db.js";
import { z } from "zod";
import { adminKey } from "../middleware/auth.js";

export const router = Router();

// Calculate availability for a given barber, date, and service
router.get("/availability", async (req, res) => {
  const schema = z.object({
    barber_id: z.coerce.number().int().positive(),
    service_id: z.coerce.number().int().positive(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) // YYYY-MM-DD
  });
  const parse = schema.safeParse(req.query);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });

  const { barber_id, service_id, date } = parse.data;

  const [[service]] = await pool.query("SELECT duration_min FROM services WHERE id = ?", [service_id]);
  if (!service) return res.status(404).json({ error: "Service not found" });

  const duration = service.duration_min;

  // Working hours 09:00-19:00 on the given date (local time assumption)
  const startHour = 9;
  const endHour = 19;

  // Load existing appointments for that barber
  const [apts] = await pool.query(
    "SELECT start_time, end_time FROM appointments WHERE barber_id = ? AND DATE(start_time) = ? AND status <> 'cancelled'",
    [barber_id, date]
  );

  function toStr(h, m=0) {
    return `${str(h)}:${str(m)}`;
  }
  function str(n){ return n.toString().padStart(2, "0"); }

  const slots = [];
  for (let h = startHour; h <= endHour - Math.ceil(duration/60); h++) {
    for (let m of [0, 30]) {
      const start = `${date} ${str(h)}:${str(m)}:00`;
      // calculate end based on duration
      const endDate = new Date(`${date}T${str(h)}:${str(m)}:00`);
      endDate.setMinutes(endDate.getMinutes() + duration);
      const end = `${date} ${str(endDate.getHours())}:${str(endDate.getMinutes())}:00`;

      // check overlap with existing appointments
      const overlaps = apts.some(a => {
        const s = new Date(a.start_time);
        const e = new Date(a.end_time);
        const S = new Date(start.replace(" ", "T"));
        const E = new Date(end.replace(" ", "T"));
        return S < e && E > s;
      });
      if (!overlaps) slots.push({ time: `${str(h)}:${str(m)}` });
    }
  }

  res.json({ date, service_id, barber_id, duration_min: duration, slots });
});

// Admin list (requires x-admin-key)
router.get("/", adminKey, async (req, res) => {
  const { date } = req.query;
  if (!date) {
    const [rows] = await pool.query(
      `SELECT a.id, a.start_time, a.end_time, a.status,
              b.name AS barber, s.name AS service, s.duration_min, s.price_cents,
              c.name AS customer_name, c.email, c.phone
       FROM appointments a
       JOIN barbers b ON b.id = a.barber_id
       JOIN services s ON s.id = a.service_id
       JOIN customers c ON c.id = a.customer_id
       ORDER BY a.start_time DESC
       LIMIT 100`
    );
    return res.json(rows);
  }
  const [rows] = await pool.query(
    `SELECT a.id, a.start_time, a.end_time, a.status,
            b.name AS barber, s.name AS service, s.duration_min, s.price_cents,
            c.name AS customer_name, c.email, c.phone
     FROM appointments a
     JOIN barbers b ON b.id = a.barber_id
     JOIN services s ON s.id = a.service_id
     JOIN customers c ON c.id = a.customer_id
     WHERE DATE(a.start_time) = ?
     ORDER BY a.start_time`,
    [date]
  );
  res.json(rows);
});

// Public booking
router.post("/", async (req, res) => {
  const schema = z.object({
    barber_id: z.coerce.number().int().positive(),
    service_id: z.coerce.number().int().positive(),
    name: z.string().min(2),
    email: z.string().email(),
    phone: z.string().min(7),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    time: z.string().regex(/^\d{2}:\d{2}$/),
    notes: z.string().max(500).optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { barber_id, service_id, name, email, phone, date, time, notes } = parsed.data;

  const [[service]] = await pool.query("SELECT duration_min FROM services WHERE id = ?", [service_id]);
  if (!service) return res.status(404).json({ error: "Service not found" });

  const start = new Date(`${date}T${time}:00`);
  const end = new Date(start);
  end.setMinutes(end.getMinutes() + service.duration_min);

  // Ensure no overlap
  const [conflict] = await pool.query(
    `SELECT id FROM appointments
     WHERE barber_id = ?
       AND status <> 'cancelled'
       AND start_time < ? AND end_time > ?
     LIMIT 1`,
    [barber_id, end, start]
  );
  if (conflict.length) return res.status(409).json({ error: "Time slot already booked" });

  // Upsert customer
  const [c1] = await pool.query("SELECT id FROM customers WHERE email = ?", [email]);
  let customer_id;
  if (c1.length) {
    customer_id = c1[0].id;
    await pool.query("UPDATE customers SET name = ?, phone = ? WHERE id = ?", [name, phone, customer_id]);
  } else {
    const [ins] = await pool.query("INSERT INTO customers (name, email, phone) VALUES (?, ?, ?)", [name, email, phone]);
    customer_id = ins.insertId;
  }

  const [insApt] = await pool.query(
    `INSERT INTO appointments (barber_id, service_id, customer_id, start_time, end_time, status, notes)
     VALUES (?, ?, ?, ?, ?, 'booked', ?)`,
    [barber_id, service_id, customer_id, start, end, notes ?? null]
  );

  res.status(201).json({ id: insApt.insertId, start_time: start, end_time: end, status: "booked" });
});

// Admin update status
router.patch("/:id/status", adminKey, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const allowed = ["booked", "cancelled", "completed"];
  if (!allowed.includes(status)) return res.status(400).json({ error: "Invalid status" });
  const [r] = await pool.query("UPDATE appointments SET status = ?, updated_at = NOW() WHERE id = ?", [status, id]);
  if (r.affectedRows === 0) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

// Admin delete
router.delete("/:id", adminKey, async (req, res) => {
  const { id } = req.params;
  const [r] = await pool.query("DELETE FROM appointments WHERE id = ?", [id]);
  if (r.affectedRows === 0) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});
