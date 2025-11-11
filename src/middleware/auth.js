// Simple API key middleware for admin routes
export function adminKey(req, res, next) {
  const headerKey = req.header("x-admin-key");
  const expected = process.env.ADMIN_KEY || "changeme";
  if (!headerKey || headerKey !== expected) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}
