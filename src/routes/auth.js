import { Router } from "express";
import bcrypt from "bcryptjs";
import { User, Product } from "../models/index.js";
import { publicUser, requireAuth, signUser } from "../middleware/auth.js";

const router = Router();

router.post("/register", async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password || String(password).length < 8) {
    return res.status(400).json({ error: "Name, email and a password of at least 8 characters are required" });
  }
  const exists = await User.findOne({ email: String(email).toLowerCase() });
  if (exists) return res.status(409).json({ error: "An account with this email already exists" });
  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 10),
    role: "customer",
  });
  res.status(201).json({ token: signUser(user), user: publicUser(user) });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: String(email || "").toLowerCase() });
  if (!user || !user.active || !(await bcrypt.compare(password || "", user.passwordHash))) {
    return res.status(401).json({ error: "Email or password is incorrect" });
  }
  res.json({ token: signUser(user), user: publicUser(user) });
});

router.get("/me", requireAuth, async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.patch("/profile", requireAuth, async (req, res) => {
  const { name, phone } = req.body || {};
  if (name) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

router.post("/addresses", requireAuth, async (req, res) => {
  const address = req.body || {};
  if (!address.line1 || !address.suburb || !address.postcode) {
    return res.status(400).json({ error: "Address, suburb and postcode are required" });
  }
  if (address.isDefault) req.user.addresses.forEach((item) => { item.isDefault = false; });
  req.user.addresses.push(address);
  await req.user.save();
  res.status(201).json({ user: publicUser(req.user) });
});

router.delete("/addresses/:id", requireAuth, async (req, res) => {
  req.user.addresses = req.user.addresses.filter((item) => item._id.toString() !== req.params.id);
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

router.get("/wishlist", requireAuth, async (req, res) => {
  const products = await Product.find({ _id: { $in: req.user.wishlist } }).populate("category");
  res.json({ products });
});

router.post("/wishlist/:productId", requireAuth, async (req, res) => {
  const id = req.params.productId;
  const exists = req.user.wishlist.some((item) => item.toString() === id);
  req.user.wishlist = exists
    ? req.user.wishlist.filter((item) => item.toString() !== id)
    : [...req.user.wishlist, id];
  await req.user.save();
  res.json({ wishlist: req.user.wishlist, saved: !exists });
});

export default router;
