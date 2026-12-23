import { Router } from "express";
import {
  Category,
  Product,
  Homepage,
  Recipe,
  Journal,
  Page,
  Setting,
  Review,
  Newsletter,
  Message,
  Registration,
  Coupon,
} from "../models/index.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { applyCoupon } from "../utils/pricing.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ ok: true, service: "naulomatic-api" });
});

router.get("/home", async (_req, res) => {
  const [homepage, categories, bestsellers, recipes, settings] = await Promise.all([
    Homepage.findOne({ key: "home" }),
    Category.find().sort({ sort: 1 }),
    Product.find({ status: "published", bestseller: true }).populate("category").limit(12),
    Recipe.find({ status: "published" }).limit(6),
    Setting.find(),
  ]);
  const settingsMap = Object.fromEntries(settings.map((item) => [item.key, item.value]));
  res.json({ homepage, categories, bestsellers, recipes, settings: settingsMap });
});

router.get("/categories", async (_req, res) => {
  const categories = await Category.find().sort({ sort: 1 });
  res.json({ categories });
});

router.get("/products", async (req, res) => {
  const {
    category,
    q,
    sort = "featured",
    colour,
    min,
    max,
    featured,
    bestseller,
    page = 1,
    limit = 24,
  } = req.query;
  const filter = { status: "published" };
  if (category) {
    const cat = await Category.findOne({ slug: category });
    if (!cat) return res.json({ products: [], total: 0, page: 1 });
    filter.category = cat._id;
  }
  if (q) {
    filter.$or = [
      { name: { $regex: q, $options: "i" } },
      { shortDescription: { $regex: q, $options: "i" } },
      { tags: { $regex: q, $options: "i" } },
    ];
  }
  if (colour) filter["colours.name"] = colour;
  if (min || max) {
    filter.price = {};
    if (min) filter.price.$gte = Number(min);
    if (max) filter.price.$lte = Number(max);
  }
  if (featured === "true") filter.featured = true;
  if (bestseller === "true") filter.bestseller = true;

  const sortMap = {
    featured: { featured: -1, bestseller: -1, name: 1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    name: { name: 1 },
    rating: { rating: -1 },
    newest: { createdAt: -1 },
  };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(48, Math.max(1, Number(limit) || 24));
  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("category")
      .sort(sortMap[sort] || sortMap.featured)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Product.countDocuments(filter),
  ]);
  res.json({ products, total, page: pageNum, pages: Math.ceil(total / limitNum) });
});

router.get("/products/:slug", async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, status: "published" }).populate("category");
  if (!product) return res.status(404).json({ error: "Product not found" });
  const [related, reviews] = await Promise.all([
    Product.find({
      status: "published",
      category: product.category?._id || product.category,
      _id: { $ne: product._id },
    }).limit(4),
    Review.find({ product: product._id, status: "approved" }).sort({ createdAt: -1 }),
  ]);
  res.json({ product, related, reviews });
});

router.post("/products/:slug/reviews", optionalAuth, async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug });
  if (!product) return res.status(404).json({ error: "Product not found" });
  const { name, rating, title, body } = req.body || {};
  if (!rating || !body) return res.status(400).json({ error: "Rating and review text are required" });
  const review = await Review.create({
    product: product._id,
    user: req.user?._id,
    name: name || req.user?.name || "Guest",
    rating: Number(rating),
    title,
    body,
    status: "pending",
  });
  res.status(201).json({ review, message: "Thank you. Your review will appear after moderation." });
});

router.get("/recipes", async (_req, res) => {
  res.json({ recipes: await Recipe.find({ status: "published" }).sort({ title: 1 }) });
});

router.get("/recipes/:slug", async (req, res) => {
  const recipe = await Recipe.findOne({ slug: req.params.slug, status: "published" });
  if (!recipe) return res.status(404).json({ error: "Recipe not found" });
  res.json({ recipe });
});

router.get("/journal", async (_req, res) => {
  res.json({ posts: await Journal.find({ status: "published" }).sort({ publishedAt: -1 }) });
});

router.get("/journal/:slug", async (req, res) => {
  const post = await Journal.findOne({ slug: req.params.slug, status: "published" });
  if (!post) return res.status(404).json({ error: "Story not found" });
  res.json({ post });
});

router.get("/pages/:slug", async (req, res) => {
  const page = await Page.findOne({ slug: req.params.slug, status: "published" });
  if (!page) return res.status(404).json({ error: "Page not found" });
  res.json({ page });
});

router.get("/settings", async (_req, res) => {
  const settings = await Setting.find();
  res.json({ settings: Object.fromEntries(settings.map((item) => [item.key, item.value])) });
});

router.post("/newsletter", async (req, res) => {
  const email = String(req.body?.email || "").toLowerCase().trim();
  if (!email.includes("@")) return res.status(400).json({ error: "Enter a valid email address" });
  await Newsletter.updateOne({ email }, { email }, { upsert: true });
  res.json({ message: "You are on the list. Your welcome code is NAULO10." });
});

router.post("/contact", async (req, res) => {
  const { name, email, message, topic } = req.body || {};
  if (!name || !email || !message) return res.status(400).json({ error: "Please complete the form" });
  await Message.create({ name, email, message, topic });
  res.json({ message: "Thank you. Our care team will reply within one business day." });
});

router.post("/coupons/validate", async (req, res) => {
  const coupon = await Coupon.findOne({ code: String(req.body?.code || "").toUpperCase() });
  if (!coupon) return res.status(404).json({ error: "That code is not recognised" });
  try {
    const result = applyCoupon(Number(req.body?.subtotal || 0), coupon);
    res.json({ coupon: { code: coupon.code, type: coupon.type, value: coupon.value }, ...result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post("/registrations", optionalAuth, async (req, res) => {
  const { email, productName, serial, purchasedAt } = req.body || {};
  if (!productName || !serial) return res.status(400).json({ error: "Product and serial number are required" });
  const registration = await Registration.create({
    user: req.user?._id,
    email: email || req.user?.email,
    productName,
    serial,
    purchasedAt,
  });
  res.status(201).json({ registration, message: "Your product is registered." });
});

router.get("/registrations", requireAuth, async (req, res) => {
  res.json({ registrations: await Registration.find({ user: req.user._id }).sort({ createdAt: -1 }) });
});

export default router;
