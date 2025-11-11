import express from "express";
import cors from "cors";
import helmet from "helmet";
import "dotenv/config.js";
import { router as barbersRouter } from "./src/routes/barbers.js";
import { router as servicesRouter } from "./src/routes/services.js";
import { router as appointmentsRouter } from "./src/routes/appointments.js";

const app = express();
app.use(helmet());
app.use(cors({ origin: ["http://localhost:5173", "http://127.0.0.1:5173"], credentials: true }));
app.use(express.json());

app.get("/", (_, res) => {
  res.json({ ok: true, name: "Barbería API", version: "1.0.0" });
});

app.use("/api/barbers", barbersRouter);
app.use("/api/services", servicesRouter);
app.use("/api/appointments", appointmentsRouter);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log("✅ API running on http://localhost:" + PORT));
