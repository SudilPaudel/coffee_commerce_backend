import jwt from "jsonwebtoken";
import { User } from "../models/index.js";

export const JWT_SECRET = process.env.JWT_SECRET || "naulomatic-dev-secret-change-me";

export function signUser(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role, email: user.email },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || "",
    addresses: user.addresses || [],
    wishlist: user.wishlist || [],
  };
}

export async function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return next();
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.id);
    if (user?.active) req.user = user;
  } catch {
    req.user = null;
  }
  next();
}

export async function requireAuth(req, res, next) {
  await optionalAuth(req, res, async () => {
    if (!req.user) return res.status(401).json({ error: "Please sign in to continue" });
    next();
  });
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "You do not have access to this area" });
    }
    next();
  };
}

export const staffRoles = ["admin", "editor", "support"];
export const contentRoles = ["admin", "editor"];
export const orderRoles = ["admin", "support"];
