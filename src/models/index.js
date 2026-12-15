import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, default: "Home" },
    firstName: String,
    lastName: String,
    line1: String,
    line2: String,
    suburb: String,
    state: String,
    postcode: String,
    country: { type: String, default: "Australia" },
    phone: String,
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["customer", "admin", "editor", "support"],
      default: "customer",
    },
    phone: String,
    addresses: [addressSchema],
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: String,
    image: String,
    featured: { type: Boolean, default: true },
    sort: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    sku: { type: String, required: true, unique: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    shortDescription: String,
    description: String,
    price: { type: Number, required: true },
    compareAtPrice: Number,
    images: [String],
    colours: [
      {
        name: String,
        hex: String,
      },
    ],
    specs: [{ label: String, value: String }],
    stock: { type: Number, default: 0 },
    featured: { type: Boolean, default: false },
    bestseller: { type: Boolean, default: false },
    tags: [String],
    status: { type: String, enum: ["draft", "published", "archived"], default: "published" },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    warranty: { type: String, default: "2 year warranty" },
    applianceKind: { type: String, default: "espresso" },
  },
  { timestamps: true }
);

productSchema.index({ name: "text", shortDescription: "text", description: "text", tags: "text" });

const cartSchema = new mongoose.Schema(
  {
    owner: { type: String, required: true, index: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: String,
        slug: String,
        image: String,
        colour: String,
        price: Number,
        quantity: Number,
      },
    ],
    couponCode: String,
  },
  { timestamps: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    email: { type: String, required: true, lowercase: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: String,
        slug: String,
        image: String,
        colour: String,
        price: Number,
        quantity: Number,
        sku: String,
      },
    ],
    shippingAddress: addressSchema,
    billingAddress: addressSchema,
    subtotal: Number,
    discount: Number,
    couponCode: String,
    shipping: Number,
    shippingMethod: { type: String, default: "standard" },
    gst: Number,
    total: Number,
    currency: { type: String, default: "AUD" },
    status: {
      type: String,
      enum: ["pending", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"],
      default: "paid",
    },
    paymentStatus: { type: String, default: "paid" },
    paymentMethod: { type: String, default: "card" },
    cardLast4: String,
    trackingNumber: String,
    customerNote: String,
    notes: [{ body: String, author: String, createdAt: { type: Date, default: Date.now } }],
    timeline: [{ status: String, note: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true },
    type: { type: String, enum: ["percent", "fixed"], default: "percent" },
    value: { type: Number, required: true },
    minOrder: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    expiresAt: Date,
    usageCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const reviewSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    name: String,
    rating: { type: Number, min: 1, max: 5, required: true },
    title: String,
    body: String,
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  },
  { timestamps: true }
);

const pageSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    body: String,
    seoTitle: String,
    seoDescription: String,
    status: { type: String, enum: ["draft", "published"], default: "published" },
  },
  { timestamps: true }
);

const homepageSchema = new mongoose.Schema(
  {
    key: { type: String, default: "home", unique: true },
    announcement: String,
    heroVideo: String,
    heroPoster: String,
    hero: [
      {
        eyebrow: String,
        title: String,
        subtitle: String,
        image: String,
        ctaLabel: String,
        ctaHref: String,
      },
    ],
    sections: [
      {
        kind: String,
        title: String,
        body: String,
        image: String,
        ctaLabel: String,
        ctaHref: String,
      },
    ],
  },
  { timestamps: true }
);

const recipeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    excerpt: String,
    body: String,
    image: String,
    appliance: String,
    time: String,
    servings: String,
    ingredients: [String],
    steps: [String],
    status: { type: String, enum: ["draft", "published"], default: "published" },
  },
  { timestamps: true }
);

const journalSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    excerpt: String,
    body: String,
    image: String,
    status: { type: String, enum: ["draft", "published"], default: "published" },
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true },
    value: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

const mediaSchema = new mongoose.Schema(
  {
    filename: String,
    url: String,
    alt: String,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

const newsletterSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true },
  },
  { timestamps: true }
);

const messageSchema = new mongoose.Schema(
  {
    name: String,
    email: String,
    topic: String,
    message: String,
    status: { type: String, enum: ["new", "read", "closed"], default: "new" },
  },
  { timestamps: true }
);

const registrationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    email: String,
    productName: String,
    serial: String,
    purchasedAt: Date,
  },
  { timestamps: true }
);

const auditSchema = new mongoose.Schema(
  {
    actor: String,
    action: String,
    entity: String,
    meta: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);
export const Category = mongoose.model("Category", categorySchema);
export const Product = mongoose.model("Product", productSchema);
export const Cart = mongoose.model("Cart", cartSchema);
export const Order = mongoose.model("Order", orderSchema);
export const Coupon = mongoose.model("Coupon", couponSchema);
export const Review = mongoose.model("Review", reviewSchema);
export const Page = mongoose.model("Page", pageSchema);
export const Homepage = mongoose.model("Homepage", homepageSchema);
export const Recipe = mongoose.model("Recipe", recipeSchema);
export const Journal = mongoose.model("Journal", journalSchema);
export const Setting = mongoose.model("Setting", settingSchema);
export const Media = mongoose.model("Media", mediaSchema);
export const Newsletter = mongoose.model("Newsletter", newsletterSchema);
export const Message = mongoose.model("Message", messageSchema);
export const Registration = mongoose.model("Registration", registrationSchema);
export const Audit = mongoose.model("Audit", auditSchema);
