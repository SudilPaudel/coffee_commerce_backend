import { Router } from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import bcrypt from "bcryptjs";
import {
  User,
  Product,
  Category,
  Order,
  Coupon,
  Review,
  Page,
  Homepage,
  Recipe,
  Journal,
  Setting,
  Media,
  Newsletter,
  Message,
  Registration,
  Audit,
} from "../models/index.js";
import { requireAuth, requireRole, staffRoles, contentRoles, orderRoles } from "../middleware/auth.js";
import { canTransition, slugify, ORDER_STATUSES } from "../utils/pricing.js";

const router = Router();
const uploadDir = path.resolve("uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_req, file, cb) => {
      const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "-");
      cb(null, `${Date.now()}-${safe}`);
    },
  }),
  limits: { fileSize: 40 * 1024 * 1024 },
});

router.use(requireAuth, requireRole(...staffRoles));

async function log(req, action, entity, meta) {
  await Audit.create({ actor: req.user.email, action, entity, meta });
}

router.get("/stats", async (_req, res) => {
  const [orders, products, customers, revenueAgg, lowStock, pendingReviews, newMessages] = await Promise.all([
    Order.countDocuments(),
    Product.countDocuments(),
    User.countDocuments({ role: "customer" }),
    Order.aggregate([
      { $match: { status: { $nin: ["cancelled", "refunded"] } } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]),
    Product.find({ stock: { $lte: 5 } }).select("name stock sku").limit(8),
    Review.countDocuments({ status: "pending" }),
    Message.countDocuments({ status: "new" }),
  ]);
  const recent = await Order.find().sort({ createdAt: -1 }).limit(8);
  const byStatus = await Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);
  res.json({
    orders,
    products,
    customers,
    revenue: revenueAgg[0]?.total || 0,
    lowStock,
    pendingReviews,
    newMessages,
    recent,
    byStatus,
  });
});

router.get("/products", requireRole("admin", "editor", "support"), async (req, res) => {
  const q = req.query.q ? { name: { $regex: req.query.q, $options: "i" } } : {};
  const products = await Product.find(q).populate("category").sort({ updatedAt: -1 });
  res.json({ products });
});

router.get("/products/:id", async (req, res) => {
  const product = await Product.findById(req.params.id).populate("category");
  if (!product) return res.status(404).json({ error: "Product not found" });
  res.json({ product });
});

router.post("/products", requireRole(...contentRoles), async (req, res) => {
  const body = { ...req.body };
  body.slug = body.slug || slugify(body.name);
  body.sku = body.sku || `SOL-${Date.now().toString().slice(-6)}`;
  const product = await Product.create(body);
  await log(req, "create", "product", { id: product._id, name: product.name });
  res.status(201).json({ product });
});

router.put("/products/:id", requireRole(...contentRoles), async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!product) return res.status(404).json({ error: "Product not found" });
  await log(req, "update", "product", { id: product._id });
  res.json({ product });
});

router.delete("/products/:id", requireRole("admin"), async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  await log(req, "delete", "product", { id: req.params.id });
  res.json({ ok: true });
});

router.get("/categories", async (_req, res) => {
  res.json({ categories: await Category.find().sort({ sort: 1 }) });
});

router.post("/categories", requireRole(...contentRoles), async (req, res) => {
  const category = await Category.create({ ...req.body, slug: req.body.slug || slugify(req.body.name) });
  res.status(201).json({ category });
});

router.put("/categories/:id", requireRole(...contentRoles), async (req, res) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ category });
});

router.delete("/categories/:id", requireRole("admin"), async (req, res) => {
  const inUse = await Product.countDocuments({ category: req.params.id });
  if (inUse) return res.status(400).json({ error: "Move or delete products in this category first" });
  await Category.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

router.get("/orders", requireRole(...orderRoles, "admin"), async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    filter.$or = [
      { orderNumber: { $regex: req.query.q, $options: "i" } },
      { email: { $regex: req.query.q, $options: "i" } },
    ];
  }
  const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json({ orders, statuses: ORDER_STATUSES });
});

router.get("/orders/export", requireRole(...orderRoles), async (_req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 });
  const header = "orderNumber,email,status,total,createdAt";
  const rows = orders.map((order) =>
    [order.orderNumber, order.email, order.status, order.total, order.createdAt.toISOString()].join(",")
  );
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=orders.csv");
  res.send([header, ...rows].join("\n"));
});

router.get("/orders/:id", requireRole(...orderRoles), async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  res.json({ order });
});

router.patch("/orders/:id/status", requireRole(...orderRoles), async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  const next = req.body?.status;
  if (!canTransition(order.status, next)) {
    return res.status(400).json({ error: `Cannot move an order from ${order.status} to ${next}` });
  }
  if (["cancelled", "refunded"].includes(next) && !["cancelled", "refunded"].includes(order.status)) {
    for (const item of order.items) {
      await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
    }
    order.paymentStatus = next === "refunded" ? "refunded" : "void";
  }
  order.status = next;
  if (req.body?.trackingNumber) order.trackingNumber = req.body.trackingNumber;
  order.timeline.push({ status: next, note: req.body?.note || `Marked ${next}` });
  await order.save();
  await log(req, "status", "order", { id: order._id, status: next });
  res.json({ order });
});

router.post("/orders/:id/notes", requireRole(...orderRoles), async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  if (!req.body?.body) return res.status(400).json({ error: "Note cannot be empty" });
  order.notes.push({ body: req.body.body, author: req.user.name });
  await order.save();
  res.json({ order });
});

router.patch("/orders/:id/tracking", requireRole(...orderRoles), async (req, res) => {
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { trackingNumber: req.body?.trackingNumber || "" },
    { new: true }
  );
  res.json({ order });
});

router.get("/customers", requireRole("admin", "support"), async (req, res) => {
  const filter = { role: "customer" };
  if (req.query.q) {
    filter.$or = [
      { name: { $regex: req.query.q, $options: "i" } },
      { email: { $regex: req.query.q, $options: "i" } },
    ];
  }
  const customers = await User.find(filter).select("-passwordHash").sort({ createdAt: -1 });
  res.json({ customers });
});

router.patch("/customers/:id", requireRole("admin"), async (req, res) => {
  const customer = await User.findByIdAndUpdate(
    req.params.id,
    { active: req.body.active },
    { new: true }
  ).select("-passwordHash");
  res.json({ customer });
});

router.get("/users", requireRole("admin"), async (_req, res) => {
  res.json({ users: await User.find({ role: { $ne: "customer" } }).select("-passwordHash") });
});

router.post("/users", requireRole("admin"), async (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: "Name, email and password are required" });
  const user = await User.create({
    name,
    email,
    role: role || "editor",
    passwordHash: await bcrypt.hash(password, 10),
  });
  res.status(201).json({ user: { id: user._id, name: user.name, email: user.email, role: user.role } });
});

function crud(pathName, Model, roles = contentRoles) {
  router.get(`/${pathName}`, async (_req, res) => {
    const docs = await Model.find().sort({ updatedAt: -1 });
    res.json({ items: docs });
  });
  router.post(`/${pathName}`, requireRole(...roles), async (req, res) => {
    const body = { ...req.body };
    if (!body.slug && body.title) body.slug = slugify(body.title);
    if (body.code) body.code = String(body.code).toUpperCase();
    const item = await Model.create(body);
    res.status(201).json({ item });
  });
  router.put(`/${pathName}/:id`, requireRole(...roles), async (req, res) => {
    const item = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ item });
  });
  router.delete(`/${pathName}/:id`, requireRole("admin", "editor"), async (req, res) => {
    await Model.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  });
}

crud("pages", Page);
crud("recipes", Recipe);
crud("journal", Journal);
crud("coupons", Coupon, ["admin", "editor"]);

router.get("/reviews", async (_req, res) => {
  res.json({ items: await Review.find().populate("product", "name").sort({ createdAt: -1 }) });
});

router.patch("/reviews/:id", requireRole(...contentRoles), async (req, res) => {
  const review = await Review.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (review && req.body.status === "approved") {
    const approved = await Review.find({ product: review.product, status: "approved" });
    const rating = approved.reduce((sum, item) => sum + item.rating, 0) / (approved.length || 1);
    await Product.findByIdAndUpdate(review.product, {
      rating: Math.round(rating * 10) / 10,
      reviewCount: approved.length,
    });
  }
  res.json({ item: review });
});

router.delete("/reviews/:id", requireRole("admin", "editor"), async (req, res) => {
  await Review.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

router.get("/homepage", async (_req, res) => {
  res.json({ homepage: await Homepage.findOne({ key: "home" }) });
});

router.put("/homepage", requireRole(...contentRoles), async (req, res) => {
  const homepage = await Homepage.findOneAndUpdate({ key: "home" }, req.body, { new: true, upsert: true });
  await log(req, "update", "homepage", {});
  res.json({ homepage });
});

router.get("/settings", async (_req, res) => {
  const settings = await Setting.find();
  res.json({ settings: Object.fromEntries(settings.map((item) => [item.key, item.value])) });
});

router.put("/settings", requireRole("admin"), async (req, res) => {
  const entries = Object.entries(req.body || {});
  for (const [key, value] of entries) {
    await Setting.updateOne({ key }, { key, value }, { upsert: true });
  }
  res.json({ ok: true });
});

router.get("/media", async (_req, res) => {
  res.json({ items: await Media.find().sort({ createdAt: -1 }) });
});

router.post("/media", requireRole(...contentRoles), upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Choose a file to upload" });
  const item = await Media.create({
    filename: req.file.filename,
    url: `/uploads/${req.file.filename}`,
    alt: req.body?.alt || req.file.originalname,
    uploadedBy: req.user._id,
  });
  res.status(201).json({ item });
});

router.delete("/media/:id", requireRole("admin", "editor"), async (req, res) => {
  const item = await Media.findByIdAndDelete(req.params.id);
  if (item?.filename) fs.promises.unlink(path.join(uploadDir, item.filename)).catch(() => {});
  res.json({ ok: true });
});

router.get("/newsletter", async (_req, res) => {
  res.json({ items: await Newsletter.find().sort({ createdAt: -1 }) });
});

router.get("/messages", async (_req, res) => {
  res.json({ items: await Message.find().sort({ createdAt: -1 }) });
});

router.patch("/messages/:id", requireRole("admin", "support", "editor"), async (req, res) => {
  res.json({ item: await Message.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true }) });
});

router.get("/registrations", async (_req, res) => {
  res.json({ items: await Registration.find().sort({ createdAt: -1 }) });
});

router.get("/audit", requireRole("admin"), async (_req, res) => {
  res.json({ items: await Audit.find().sort({ createdAt: -1 }).limit(100) });
});

export default router;
