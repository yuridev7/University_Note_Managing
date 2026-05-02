import { Router } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET, authMiddleware, type JwtPayload } from "../middleware/auth.js";

const router = Router();

const ADMIN_USERNAME = process.env.ADMIN_USERNAME ?? "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "admin1234";

router.post("/auth/login", (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string };

  if (!username || !password) {
    res.status(400).json({ error: "Identifiant et mot de passe requis" });
    return;
  }

  if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "Identifiant ou mot de passe incorrect" });
    return;
  }

  const payload: JwtPayload = { username, role: "admin" };
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "8h" });

  res.json({ token, username, role: "admin" });
});

router.get("/auth/me", authMiddleware, (req, res) => {
  const user = (req as Request & { user: JwtPayload }).user;
  res.json({ username: user.username, role: user.role });
});

export default router;
