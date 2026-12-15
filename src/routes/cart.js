import { Router } from "express";
import crypto from "crypto";
import { Cart, Product, Coupon, Order } from "../models/index.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { quoteCart, luhnValid, canTransition } from "../utils/pricing.js";

const router = Router();

function ownerKey(req) {
  if (req.user) return `user:${req.user._id}`;
  return `guest:${req.headers["x-cart-id"] || ""}`;
}

async function loadCart(req, res) {
  let owner = ownerKey(req);
  if (!req.user && !req.headers["x-cart-id"]) {
    const id = crypto.randomUUID();
    res.setHeader("x-cart-id", id);
    owner = `guest:${id}`;
    req.cartId = id;
  } else {
    req.cartId = req.headers["x-cart-id"] || null;
  }
  let cart = await Cart.findOne({ owner });
  if (!cart) cart = await Cart.create({ owner, items: [] });
  if (req.user && req.headers["x-cart-id"]) {
    const guest = await Cart.findOne({ owner: `guest:${req.headers["x-cart-id"]}` });
    if (guest?.items?.length) {
      for (const item of guest.items) {
        const match = cart.items.find(
          (row) => row.product.toString() === item.product.toString() && row.colour === item.colour
        );
        if (match) match.quantity += item.quantity;
        else cart.items.push(item);
      }
      guest.items = [];
      await guest.save();
      await cart.save();
    }
  }
  return cart;
}

async function present(cart, method = "standard") {
  let coupon = null;
  if (cart.couponCode) coupon = await Coupon.findOne({ code: cart.couponCode, active: true });
  let quote;
  try {
    quote = quoteCart(cart.items, coupon, method);
  } catch {
    cart.couponCode = undefined;
    await cart.save();
    quote = quoteCart(cart.items, null, method);
  }
  return { cart, quote, cartId: cart.owner.startsWith("guest:") ? cart.owner.slice(6) : undefined };
}

router.use(optionalAuth);

router.get("/cart", async (req, res) => {
  const cart = await loadCart(req, res);
  res.json(await present(cart, req.query.method));
});

router.post("/cart/items", async (req, res) => {
  const { productId, quantity = 1, colour } = req.body || {};
  const product = await Product.findById(productId);
  if (!product || product.status !== "published") return res.status(404).json({ error: "Product not found" });
  const qty = Math.max(1, Number(quantity) || 1);
  if (product.stock < qty) return res.status(400).json({ error: "Not enough stock for this item" });
  const cart = await loadCart(req, res);
  const chosen = colour || product.colours?.[0]?.name || "Standard";
  const existing = cart.items.find((item) => item.product.toString() === product._id.toString() && item.colour === chosen);
  if (existing) existing.quantity += qty;
  else {
    cart.items.push({
      product: product._id,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0],
      colour: chosen,
      price: product.price,
      quantity: qty,
    });
  }
  await cart.save();
  res.status(201).json(await present(cart));
});

router.patch("/cart/items/:id", async (req, res) => {
  const cart = await loadCart(req, res);
  const item = cart.items.id(req.params.id);
  if (!item) return res.status(404).json({ error: "Item not found" });
  const quantity = Number(req.body?.quantity);
  if (!quantity || quantity < 1) item.deleteOne();
  else item.quantity = quantity;
  await cart.save();
  res.json(await present(cart));
});

router.delete("/cart/items/:id", async (req, res) => {
  const cart = await loadCart(req, res);
  const item = cart.items.id(req.params.id);
  if (item) item.deleteOne();
  await cart.save();
  res.json(await present(cart));
});

router.post("/cart/coupon", async (req, res) => {
  const cart = await loadCart(req, res);
  const code = String(req.body?.code || "").toUpperCase().trim();
  if (!code) {
    cart.couponCode = undefined;
    await cart.save();
    return res.json(await present(cart));
  }
  const coupon = await Coupon.findOne({ code });
  if (!coupon) return res.status(404).json({ error: "That code is not recognised" });
  try {
    quoteCart(cart.items, coupon);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
  cart.couponCode = code;
  await cart.save();
  res.json(await present(cart));
});

router.post("/checkout", async (req, res) => {
  const cart = await loadCart(req, res);
  if (!cart.items.length) return res.status(400).json({ error: "Your bag is empty" });
  const { email, shippingAddress, billingAddress, shippingMethod = "standard", cardNumber, customerNote } = req.body || {};
  if (!email || !shippingAddress?.line1 || !shippingAddress?.suburb || !shippingAddress?.postcode) {
    return res.status(400).json({ error: "Email and a complete delivery address are required" });
  }
  if (!luhnValid(cardNumber)) {
    return res.status(400).json({ error: "Enter a valid card number." });
  }
  for (const item of cart.items) {
    const product = await Product.findById(item.product);
    if (!product || product.stock < item.quantity) {
      return res.status(400).json({ error: `${item.name} does not have enough stock` });
    }
  }
  const presented = await present(cart, shippingMethod);
  const orderNumber = `SOL-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const order = await Order.create({
    orderNumber,
    user: req.user?._id,
    email,
    items: cart.items.map((item) => ({
      product: item.product,
      name: item.name,
      slug: item.slug,
      image: item.image,
      colour: item.colour,
      price: item.price,
      quantity: item.quantity,
    })),
    shippingAddress,
    billingAddress: billingAddress || shippingAddress,
    subtotal: presented.quote.subtotal,
    discount: presented.quote.discount,
    couponCode: presented.quote.couponCode,
    shipping: presented.quote.shipping,
    shippingMethod,
    gst: presented.quote.gst,
    total: presented.quote.total,
    status: "paid",
    paymentStatus: "paid",
    cardLast4: String(cardNumber).replace(/\s+/g, "").slice(-4),
    customerNote,
    timeline: [
      { status: "paid", note: "Payment received" },
      { status: "paid", note: "Order confirmed" },
    ],
  });
  for (const item of cart.items) {
    await Product.updateOne({ _id: item.product }, { $inc: { stock: -item.quantity } });
  }
  if (presented.quote.couponCode) {
    await Coupon.updateOne({ code: presented.quote.couponCode }, { $inc: { usageCount: 1 } });
  }
  cart.items = [];
  cart.couponCode = undefined;
  await cart.save();
  res.status(201).json({ order });
});

router.get("/orders/lookup/:orderNumber", async (req, res) => {
  const order = await Order.findOne({ orderNumber: req.params.orderNumber });
  if (!order) return res.status(404).json({ error: "Order not found" });
  const email = String(req.query.email || "").toLowerCase();
  const owns = req.user && order.user && order.user.toString() === req.user._id.toString();
  if (!owns && order.email !== email) return res.status(403).json({ error: "Enter the email used for this order" });
  res.json({ order });
});

router.get("/account/orders", requireAuth, async (req, res) => {
  const orders = await Order.find({ $or: [{ user: req.user._id }, { email: req.user.email }] }).sort({ createdAt: -1 });
  res.json({ orders });
});

router.get("/account/orders/:id", requireAuth, async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    $or: [{ user: req.user._id }, { email: req.user.email }],
  });
  if (!order) return res.status(404).json({ error: "Order not found" });
  res.json({ order });
});

router.post("/account/orders/:id/cancel", requireAuth, async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    $or: [{ user: req.user._id }, { email: req.user.email }],
  });
  if (!order) return res.status(404).json({ error: "Order not found" });
  if (!canTransition(order.status, "cancelled")) {
    return res.status(400).json({ error: "This order can no longer be cancelled" });
  }
  order.status = "cancelled";
  order.paymentStatus = "refunded";
  order.timeline.push({ status: "cancelled", note: "Cancelled by customer" });
  await order.save();
  for (const item of order.items) {
    await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
  }
  res.json({ order });
});

export default router;
