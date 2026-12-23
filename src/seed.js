import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import {
  User,
  Category,
  Product,
  Cart,
  Order,
  Coupon,
  Review,
  Page,
  Homepage,
  Recipe,
  Journal,
  Setting,
  Newsletter,
  Message,
  Registration,
  Audit,
  Media,
} from "./models/index.js";
import { syncSeedAssets } from "./seedAssets.js";

const colours = {
  steel: { name: "Brushed Steel", hex: "#c5c2bb" },
  ink: { name: "Ink Black", hex: "#1d1b19" },
  salt: { name: "Sea Salt", hex: "#e7e2d8" },
  clay: { name: "Terracotta", hex: "#b56445" },
  olive: { name: "Olive", hex: "#5d6a4a" },
  brass: { name: "Warm Brass", hex: "#b08968" },
};

const categories = [
  ["Espresso", "espresso", "Machines for everyday espresso, milk drinks and slower weekend rituals.", "/images/machine-cafe.jpg", 1],
  ["Grinders", "grinders", "Burr grinders that keep dose and texture consistent from the first cup.", "/images/beans.jpg", 2],
  ["Drip Coffee", "drip-coffee", "Filter brewers for generous pots and quieter mornings.", "/images/pour.jpg", 3],
  ["Ovens & Air Fryers", "ovens", "Countertop ovens for roasting, baking, air frying and slow evenings.", "/images/kitchen3.jpg", 4],
  ["Juicers", "juicers", "Cold extraction juicers for fruit, greens and bright starts.", "/images/juice.jpg", 5],
  ["Blenders", "blenders", "Quiet, powerful blenders for smoothies, soups and batters.", "/images/smoothie.jpg", 6],
  ["Toasters", "toasters", "Toasters that brown by shade, with room for thicker slices.", "/images/toast.jpg", 7],
  ["Kettles & Tea", "kettles", "Variable temperature kettles and tea makers.", "/images/cup.jpg", 8],
  ["Coffee", "coffee", "Freshly roasted blends and single origins for home brewing.", "/images/beans2.jpg", 9],
  ["Care & Accessories", "accessories", "Cleaning, milk, filtration and the small tools that keep machines precise.", "/images/latte.jpg", 10],
  ["Food Prep", "food-prep", "Processors and mixers for weeknight cooking.", "/images/salad.jpg", 11],
];

const products = [
  ["Naulomatic Barista One", "barista-one", "NAU-B1", "espresso", 749, 849, "Grind, dose and extract in one calm sequence.", "The Barista One brings a conical burr grinder, a 54 mm portafilter and a steam wand into a footprint that still leaves room on the bench. Heat settles quickly, the shot timer stays visible, and the milk wand textures for both flat whites and softer cappuccinos.", ["/images/machine-cafe.jpg", "/images/hero-espresso.jpg"], [colours.steel, colours.ink, colours.salt, colours.clay], true, true, "espresso", 28, 4.8, 126, ["espresso", "grinder", "bestseller"]],
  ["Naulomatic Compact Crema", "compact-crema", "NAU-CC", "espresso", 549, null, "A smaller machine with a serious shot.", "Compact Crema is made for apartments and first home bars. A thermo-style heater reaches brew temperature quickly, the steam wand is simple to learn, and the drip tray lifts out in one piece.", ["/images/espresso.jpg", "/images/cup.jpg"], [colours.ink, colours.steel, colours.salt], true, true, "espresso", 34, 4.6, 88, ["espresso", "compact"]],
  ["Naulomatic Atelier Dual", "atelier-dual", "NAU-AD", "espresso", 1890, 2090, "Two boilers, one unhurried morning.", "Atelier Dual keeps brew water and steam independent, so espresso and milk can happen together without waiting. Use the manual profile when you want to shape a shot, or save a house recipe for weekdays.", ["/images/hero-espresso.jpg", "/images/machine-cafe.jpg"], [colours.steel, colours.ink, colours.brass], true, true, "espresso", 12, 4.9, 64, ["espresso", "dual boiler"]],
  ["Naulomatic Linea Touch", "linea-touch", "NAU-LT", "espresso", 3290, null, "Guided espresso, with room to take over.", "Linea Touch grinds, doses and tamps with gentle guidance, then lets you switch to manual control. Milk texture is adjustable across dairy and plant milks, and the display walks a new barista through dialling in.", ["/images/machine-cafe.jpg", "/images/latte.jpg"], [colours.steel, colours.salt, colours.ink], true, true, "espresso", 9, 4.9, 41, ["espresso", "automatic"]],
  ["Naulomatic Pour Studio", "pour-studio", "NAU-PS", "espresso", 1190, null, "Manual control for people who like the ritual.", "Pour Studio is a compact lever-inspired machine with pressure profiling and a cool-touch steam wand. It rewards attention and returns a cup with clarity.", ["/images/hero-espresso.jpg", "/images/pour.jpg"], [colours.steel, colours.olive], false, false, "espresso", 15, 4.7, 22, ["espresso", "manual"]],
  ["Naulomatic Dose Control", "dose-control", "NAU-DC", "grinders", 329, 369, "Timed dosing with a clean, quiet grind.", "Dose Control uses hardened steel burrs and a timed collar so the same dose lands in the basket each morning. The hopper holds 340 g and the grounds bin slides free for cleaning.", ["/images/beans.jpg", "/images/beans2.jpg"], [colours.steel, colours.ink], true, true, "grinder", 40, 4.5, 73, ["grinder"]],
  ["Naulomatic Precision Burr", "precision-burr", "NAU-PB", "grinders", 449, null, "Finer steps for espresso and filter alike.", "Precision Burr offers 60 grind settings and a low-retention path. Switch from a dense espresso grind to a brighter filter grind without losing the previous setting.", ["/images/beans2.jpg", "/images/beans.jpg"], [colours.steel, colours.salt, colours.ink], true, false, "grinder", 22, 4.7, 39, ["grinder"]],
  ["Naulomatic Morning Filter", "morning-filter", "NAU-MF", "drip-coffee", 279, null, "A full carafe, brewed evenly.", "Morning Filter blooms the grounds, then pulses water across the bed for a balanced pot. The carafe keeps coffee warm without scorching it, and the basket rinses clean.", ["/images/pour.jpg", "/images/drip.jpg"], [colours.steel, colours.ink, colours.salt], true, true, "filter", 26, 4.4, 51, ["filter", "drip"]],
  ["Naulomatic Hearth Oven", "hearth-oven", "NAU-HO", "ovens", 499, 549, "Roast, bake and air fry on one bench.", "Hearth Oven uses even airflow and a wide cavity for trays, a roast and a weeknight pizza. Presets cover toast, bake, roast, air fry and slow cook, with a light that shows colour as it develops.", ["/images/kitchen3.jpg", "/images/bread.jpg"], [colours.salt, colours.steel, colours.ink], true, true, "oven", 18, 4.6, 57, ["oven", "air fry"]],
  ["Naulomatic Air Crisp", "air-crisp", "NAU-AC", "ovens", 429, null, "Crisp edges with less oil.", "Air Crisp circulates hot air around a basket sized for two generous serves. A shake reminder keeps chips and vegetables turning, and the basket is dishwasher safe.", ["/images/kitchen4.jpg", "/images/breakfast.jpg"], [colours.ink, colours.salt, colours.olive], false, true, "oven", 21, 4.5, 44, ["air fryer"]],
  ["Naulomatic Hearth Compact", "hearth-compact", "NAU-HC", "ovens", 349, null, "A smaller oven for smaller kitchens.", "Hearth Compact toasts, bakes and reheats without taking the whole bench. The door drops softly and the crumb tray slides out from the front.", ["/images/bread.jpg", "/images/kitchen3.jpg"], [colours.salt, colours.clay], false, false, "oven", 17, 4.3, 19, ["oven"]],
  ["Naulomatic Cold Fountain", "cold-fountain", "NAU-CF", "juicers", 379, 419, "Whole fruit, less prep, brighter juice.", "Cold Fountain takes larger pieces through a wide chute and separates juice from pulp in seconds. A slow speed suits leafy greens, and a faster speed handles apples and citrus.", ["/images/juice.jpg", "/images/smoothie.jpg"], [colours.steel, colours.salt], true, true, "juicer", 24, 4.5, 33, ["juicer"]],
  ["Naulomatic Velvet Blender", "velvet-blender", "NAU-VB", "blenders", 299, null, "Smooth texture without the shout.", "Velvet Blender uses a quiet motor housing and a tamper for thick blends. It handles frozen fruit, soups and nut butters, then rinses with warm water and a drop of detergent.", ["/images/smoothie.jpg", "/images/juice.jpg"], [colours.ink, colours.steel, colours.olive], true, true, "blender", 30, 4.6, 47, ["blender"]],
  ["Naulomatic Shade Toaster", "shade-toaster", "NAU-ST", "toasters", 189, 219, "Toast by colour, not by guesswork.", "Shade Toaster watches the surface of the bread and lifts when it reaches the shade you chose. Wide slots take sourdough, and a frozen setting adds time without burning the crust.", ["/images/toast.jpg", "/images/breakfast.jpg"], [colours.steel, colours.ink, colours.salt, colours.clay], true, true, "toaster", 36, 4.7, 91, ["toaster"]],
  ["Naulomatic Shade Long", "shade-long", "NAU-SL", "toasters", 229, null, "Four long slices for slower breakfasts.", "Shade Long keeps the same shade sensing in a four-slice body, with independent controls on each side.", ["/images/toast.jpg", "/images/bread.jpg"], [colours.steel, colours.brass], false, false, "toaster", 14, 4.4, 16, ["toaster"]],
  ["Naulomatic Pour Kettle", "pour-kettle", "NAU-PK", "kettles", 159, null, "A steady pour for tea and filter coffee.", "Pour Kettle holds temperature for twenty minutes and pours in a thin, controlled stream. Presets cover green tea, black tea and filter coffee.", ["/images/cup.jpg", "/images/pour.jpg"], [colours.steel, colours.ink, colours.salt], true, true, "kettle", 42, 4.6, 38, ["kettle"]],
  ["Naulomatic Leaf Kettle", "leaf-kettle", "NAU-LK", "kettles", 199, null, "Steep leaves in the kettle, then pour clear.", "Leaf Kettle lowers a basket for loose tea and lifts it when the steep is done. Variable heat keeps delicate leaves from turning bitter.", ["/images/cup.jpg", "/images/latte.jpg"], [colours.salt, colours.olive], false, false, "kettle", 19, 4.3, 12, ["kettle", "tea"]],
  ["House Blend 1kg", "house-blend", "NAU-HB", "coffee", 42, null, "Chocolate, hazelnut and a soft citrus finish.", "Roasted in small batches for milk drinks and longer blacks. Whole beans, packed soon after roasting, with a recommended rest of five days.", ["/images/beans.jpg", "/images/beans2.jpg"], [], true, true, "coffee", 80, 4.8, 102, ["coffee", "beans"]],
  ["Yirgacheffe Morning", "yirgacheffe-morning", "NAU-YM", "coffee", 28, null, "Floral, tea-like and bright.", "A washed Ethiopian coffee that suits filter and a lighter espresso. Expect jasmine, bergamot and a clean finish.", ["/images/beans2.jpg", "/images/pour.jpg"], [], false, true, "coffee", 54, 4.7, 29, ["coffee", "single origin"]],
  ["Evening Decaf", "evening-decaf", "NAU-ED", "coffee", 26, null, "The same comfort, without the late edge.", "Sugarcane decaf with cocoa and toasted almond notes. Made for the cup after dinner.", ["/images/beans.jpg", "/images/cup.jpg"], [], false, false, "coffee", 47, 4.5, 18, ["coffee", "decaf"]],
  ["Clean Tablets", "clean-tablets", "NAU-CT", "accessories", 18, null, "Eight tablets for a clear brew path.", "Use with espresso machines to lift coffee oils from the group head and shower screen. One tablet is a single cleaning cycle.", ["/images/latte.jpg", "/images/machine-cafe.jpg"], [], false, true, "accessory", 120, 4.6, 64, ["cleaning"]],
  ["Descale Sachets", "descale-sachets", "NAU-DS", "accessories", 16, null, "Two sachets for a full descale.", "A gentle descaling mix for kettles and espresso machines. Follow the cycle in your machine guide, then rinse with fresh water.", ["/images/cup.jpg", "/images/hero-espresso.jpg"], [], false, false, "accessory", 90, 4.4, 21, ["cleaning"]],
  ["Water Filters 6 Pack", "water-filters", "NAU-WF", "accessories", 34, null, "Softer water for a cleaner cup.", "Filters reduce scale and chlorine taste. Replace about every two months, or sooner with hard water.", ["/images/pour.jpg", "/images/cup.jpg"], [], false, false, "accessory", 70, 4.5, 27, ["filter"]],
  ["Bench Milk Jug 600ml", "milk-jug", "NAU-MJ", "accessories", 39, null, "A balanced jug for latte art.", "The spout is shaped for a fine line, and the handle stays cool enough to hold. Markings inside help with a single or double serve of milk.", ["/images/latte.jpg", "/images/machine-cafe.jpg"], [colours.steel, colours.ink], false, true, "accessory", 55, 4.7, 34, ["milk"]],
  ["Level Tamper 54mm", "level-tamper", "NAU-TM", "accessories", 49, null, "An even tamp, every basket.", "A calibrated spring stops the tamp at a consistent pressure, and the base sits level in a 54 mm basket.", ["/images/machine-cafe.jpg", "/images/beans.jpg"], [colours.steel, colours.ink], false, false, "accessory", 33, 4.6, 15, ["tamper"]],
  ["Bench Cloth Set", "bench-cloth-set", "NAU-BC", "accessories", 22, null, "Two cloths for steam wand and bench.", "One cloth is for the wand, the other for the bench. Both wash clean and dry quickly.", ["/images/hero-latte.jpg", "/images/cup.jpg"], [], false, false, "accessory", 60, 4.2, 9, ["care"]],
  ["Naulomatic Prep Nine", "prep-nine", "NAU-P9", "food-prep", 329, 359, "Chop, slice and mix in one bowl.", "Prep Nine uses a 2.6 litre bowl and colour-marked discs for slicing, grating and dough. The feed chute takes whole vegetables, and the lid locks before the motor starts.", ["/images/salad.jpg", "/images/hero-kitchen.jpg"], [colours.steel, colours.salt, colours.ink], true, true, "processor", 16, 4.5, 28, ["food processor"]],
  ["Naulomatic Hand Mix", "hand-mix", "NAU-HM", "food-prep", 149, null, "Light mixing for batters and cream.", "Hand Mix has nine speeds and beaters that release with one button. A quiet start keeps flour in the bowl.", ["/images/breakfast.jpg", "/images/hero-kitchen.jpg"], [colours.salt, colours.clay, colours.ink], false, false, "mixer", 23, 4.3, 14, ["mixer"]],
  ["Naulomatic Pizza Stone Oven", "pizza-stone", "NAU-PZ", "ovens", 599, null, "High heat for a blistered crust.", "Pizza Stone Oven reaches a high bake temperature and includes a stone sized for a generous round. Preheat guidance keeps the first pizza from sticking.", ["/images/pizza.jpg", "/images/kitchen4.jpg"], [colours.ink, colours.clay], true, false, "oven", 11, 4.6, 20, ["pizza", "oven"]],
  ["Naulomatic Citrus Press", "citrus-press", "NAU-CP", "juicers", 129, null, "A quiet press for oranges and limes.", "Citrus Press starts when the fruit is pressed down and stops when you lift it. The cone suits both small limes and larger oranges.", ["/images/juice.jpg", "/images/breakfast.jpg"], [colours.steel, colours.salt], false, false, "juicer", 27, 4.4, 11, ["citrus"]],
];

const pages = [
  ["about", "About Naulomatic", "Naulomatic makes considered coffee machines and kitchen appliances for Australian homes. We design for the first cup of the day and the slower meals that follow.\n\nOur workshop partners build machines that are serviceable, clearly marked and pleasant to use. We sell direct so care, spare parts and advice stay close to the people who use them.\n\nNaulomatic is an independent Australian brand."],
  ["shipping", "Shipping", "Standard delivery is complimentary on orders of $49 or more within Australia. Smaller orders are $9.95. Express delivery is $14.95 and is usually delivered in one to three business days.\n\nOrders placed before 1pm on a business day are packed the same day. Tracking is emailed when the parcel leaves our warehouse.\n\nWe currently deliver within Australia."],
  ["returns", "Returns", "If something is not right, contact us within 30 days of delivery. Unused products in original packaging can be returned for a refund to the original payment method.\n\nIf an item arrives damaged, send a photo within 48 hours and we will arrange a replacement or refund, including return freight.\n\nChange-of-mind returns are free for unopened items. Opened appliances can be returned if they are complete and unmarked."],
  ["warranty", "Warranty", "Naulomatic appliances include a two year warranty against manufacturing faults. Coffee, filters and cloths are covered for defects on arrival.\n\nRegister your product from your account to keep the serial number with your order history. Warranty support does not cover accidental damage, incorrect voltage or scale left untreated.\n\nKeep your proof of purchase. Our care team can start a claim from the order number."],
  ["privacy", "Privacy", "We collect the details needed to fulfil orders, manage accounts and reply to care requests. We do not sell personal information.\n\nAccount data includes name, email, delivery addresses and order history. Full card numbers are not stored. Orders keep only the last four digits of the card used at checkout.\n\nYou can ask us to correct or delete account information by writing to care@naulomatic.com.au."],
  ["terms", "Terms", "By placing an order you agree to pay the total shown at checkout, including delivery where it applies. Prices are in Australian dollars and include GST.\n\nWe may cancel an order if an item cannot be supplied, and we will refund any payment already taken.\n\nWebsite content is provided for shopping and product care. Product images are illustrative."],
  ["faq", "Frequently asked questions", "When will my order arrive? Standard delivery usually takes three to six business days after dispatch.\n\nCan I change an order? Contact us quickly. Orders that have not been packed can often be updated.\n\nDo you ship to New Zealand? Not yet. Delivery is available within Australia.\n\nHow do I register a product? Use Register a product in the footer, or do it from your account after signing in.\n\nWhich payment cards are accepted? Visa, Mastercard and American Express are accepted at checkout."],
  ["care", "Product care", "Wipe the steam wand after every jug of milk. Empty the drip tray before it reaches the mark. Descale when the machine asks, or every two to three months with hard water.\n\nUse filtered water where you can. A clean shower screen keeps espresso flowing evenly.\n\nFor ovens, let the cavity cool before wiping. Wash baskets and trays in warm soapy water."],
  ["stores", "Where to find us", "Naulomatic is sold online, with dispatch from Melbourne.\n\nFor a product demonstration, write to care@naulomatic.com.au and we will share the next open bench session in Melbourne, Sydney or Brisbane.\n\nAuthorised service partners can inspect machines under warranty. Start with our care team so the visit is recorded against your serial number."],
  ["contact", "Contact", "Our care team replies within one business day, Monday to Friday.\n\nEmail care@naulomatic.com.au\nHours 8:30am to 5:00pm AEST"],
  ["cookies", "Cookie notice", "We use a small number of cookies and similar storage to keep your bag, sign-in and cookie choice. Optional measurement stays off unless you accept it.\n\nYou can change this choice at any time from Cookie settings in the footer."],
];

export function resolveMongoUri() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (uri) return uri;
  if (process.env.NODE_ENV === "production") {
    throw new Error("MONGO_URI (or MONGODB_URI) must be set in production.");
  }
  return "mongodb://127.0.0.1:27017/naulomatic_commerce";
}

export async function seedDatabase({ ifEmpty = false, reuseConnection = false } = {}) {
  console.log("Copying seed images into uploads…");
  const mediaFiles = syncSeedAssets();
  console.log(`Copied ${mediaFiles.length} media files.`);

  if (!reuseConnection) {
    await mongoose.connect(resolveMongoUri());
  }

  try {
    if (ifEmpty) {
      const [userCount, productCount] = await Promise.all([
        User.countDocuments(),
        Product.countDocuments(),
      ]);
      if (userCount > 0 || productCount > 0) {
        console.log(`Database already has data (${userCount} users, ${productCount} products). Skipping seed.`);
        return { seeded: false, mediaCount: mediaFiles.length };
      }
    }

    await Promise.all(
      [User, Category, Product, Cart, Order, Coupon, Review, Page, Homepage, Recipe, Journal, Setting, Newsletter, Message, Registration, Audit, Media].map(
        (model) => model.deleteMany({})
      )
    );

    await Media.insertMany(mediaFiles);

  const password = await bcrypt.hash("NaulomaticAdmin!23", 10);
  const customerPassword = await bcrypt.hash("NaulomaticHome!23", 10);
  const [admin, editor, support, customer] = await User.create([
    { name: "Naulomatic Admin", email: "admin@naulomatic.example", passwordHash: password, role: "admin" },
    { name: "Mira Chen", email: "editor@naulomatic.example", passwordHash: password, role: "editor" },
    { name: "Jonah Blake", email: "support@naulomatic.example", passwordHash: password, role: "support" },
    {
      name: "Alex Rivera",
      email: "customer@naulomatic.example",
      passwordHash: customerPassword,
      role: "customer",
      phone: "0400 000 000",
      addresses: [
        {
          label: "Home",
          firstName: "Alex",
          lastName: "Rivera",
          line1: "18 Harbour Street",
          suburb: "Brunswick",
          state: "VIC",
          postcode: "3056",
          country: "Australia",
          phone: "0400 000 000",
          isDefault: true,
        },
      ],
    },
  ]);

  const categoryDocs = await Category.create(
    categories.map(([name, slug, description, image, sort]) => ({ name, slug, description, image, sort, featured: true }))
  );
  const bySlug = Object.fromEntries(categoryDocs.map((item) => [item.slug, item]));

  const productDocs = await Product.insertMany(
    products.map((row) => {
      const [name, slug, sku, category, price, compareAtPrice, shortDescription, description, images, colourList, featured, bestseller, applianceKind, stock, rating, reviewCount, tags] = row;
      return {
        name,
        slug,
        sku,
        category: bySlug[category]._id,
        price,
        compareAtPrice: compareAtPrice || undefined,
        shortDescription,
        description,
        images,
        colours: colourList,
        featured,
        bestseller,
        applianceKind,
        stock,
        rating,
        reviewCount,
        tags,
        status: "published",
        specs: [
          { label: "Finish options", value: colourList.length ? colourList.map((c) => c.name).join(", ") : "Natural" },
          { label: "Warranty", value: category === "coffee" || category === "accessories" ? "Covered on arrival" : "2 years" },
          { label: "Made for", value: "Australian homes, 220–240V" },
          { label: "In the box", value: "Appliance, quick start guide and care notes" },
        ],
      };
    })
  );

  await Review.create([
    { product: productDocs[0]._id, user: customer._id, name: "Alex Rivera", rating: 5, title: "Quiet mornings", body: "The grinder is tidy and the milk is easy to texture. It has become the first thing I use.", status: "approved" },
    { product: productDocs[0]._id, name: "Priya S.", rating: 5, title: "Worth the bench space", body: "Shots are consistent once the grind is set. The tray is simple to empty.", status: "approved" },
    { product: productDocs[1]._id, name: "Tom W.", rating: 4, title: "Good first machine", body: "Small enough for our apartment and still makes a proper flat white.", status: "approved" },
    { product: productDocs[13]._id, name: "Hannah L.", rating: 5, title: "Toast that matches", body: "The shade setting is reliable, even with thicker sourdough.", status: "approved" },
    { product: productDocs[2]._id, name: "Chris D.", rating: 5, title: "Waiting list worthy", body: "Submitted for moderation so the team can see the review queue.", status: "pending" },
  ]);

  await Coupon.create([
    { code: "NAULO10", type: "percent", value: 10, minOrder: 40, active: true },
    { code: "WELCOME25", type: "fixed", value: 25, minOrder: 150, active: true },
    { code: "BENCH15", type: "percent", value: 15, minOrder: 200, active: true },
  ]);

  await Page.insertMany(
    pages.map(([slug, title, body]) => ({
      slug,
      title,
      body,
      seoTitle: `${title} | Naulomatic`,
      seoDescription: body.slice(0, 140),
      status: "published",
    }))
  );

  await Homepage.create({
    key: "home",
    announcement: "Free shipping for orders over $49",
    heroVideo: "/uploads/hero-espresso.mp4",
    heroPoster: "/uploads/hero-espresso-poster.png",
    hero: [
      {
        eyebrow: "The morning ritual",
        title: "Because great coffee matters.",
        subtitle: "Small, simple, glorious moments. Enjoy it every single day.",
        image: "/images/hero-espresso-poster.png",
        ctaLabel: "Shop espresso machines",
        ctaHref: "/shop/espresso",
      },
      {
        eyebrow: "The evening table",
        title: "Warm ovens. Unhurried meals.",
        subtitle: "Countertop ovens that roast, bake and crisp without crowding the kitchen.",
        image: "/images/hero-kitchen.jpg",
        ctaLabel: "Shop ovens",
        ctaHref: "/shop/ovens",
      },
      {
        eyebrow: "Bright starts",
        title: "Juice with the windows open.",
        subtitle: "Cold extraction for fruit, greens and the first hour of the weekend.",
        image: "/images/juice.jpg",
        ctaLabel: "Shop juicers",
        ctaHref: "/shop/juicers",
      },
    ],
    sections: [
      {
        kind: "story",
        title: "Designed for the bench you actually use",
        body: "Naulomatic machines keep controls readable, parts reachable and finishes calm enough to live beside the kettle.",
        image: "/images/hero-latte.jpg",
        ctaLabel: "Our story",
        ctaHref: "/pages/about",
      },
      {
        kind: "promo",
        title: "A welcome for new mornings",
        body: "Join the list for recipe notes, new finishes and 10% off a first order with code NAULO10.",
        image: "/images/cup.jpg",
        ctaLabel: "Create an account",
        ctaHref: "/account/register",
      },
      {
        kind: "care",
        title: "Keep every shot clear",
        body: "Cleaning tablets, filters and descaling sachets made for Naulomatic machines, with simple cycles written on the pack.",
        image: "/images/latte.jpg",
        ctaLabel: "Shop care",
        ctaHref: "/shop/accessories",
      },
    ],
  });

  await Recipe.insertMany([
    {
      title: "Weekday Flat White",
      slug: "weekday-flat-white",
      excerpt: "A double shot and a thin layer of warm milk, ready before the day begins.",
      body: "Grind for espresso, extract a double shot, then texture milk until it sounds like paper tearing softly. Pour from a low height and finish with a small white circle.",
      image: "/images/latte.jpg",
      appliance: "Naulomatic Barista One",
      time: "6 minutes",
      servings: "1",
      ingredients: ["18 g espresso blend", "160 ml cold milk", "A warm cup"],
      steps: ["Grind and tamp evenly.", "Extract for about 28 seconds.", "Texture the milk until glossy.", "Pour and serve immediately."],
      status: "published",
    },
    {
      title: "Green Orchard Juice",
      slug: "green-orchard-juice",
      excerpt: "Apple, cucumber, mint and a little lime for a clean morning glass.",
      body: "Wash the greens, quarter the apple and juice on the slower setting first. Stir, taste for lime, and drink while it is cold.",
      image: "/images/juice.jpg",
      appliance: "Naulomatic Cold Fountain",
      time: "8 minutes",
      servings: "2",
      ingredients: ["2 green apples", "1 cucumber", "A handful of mint", "Juice of half a lime"],
      steps: ["Wash and chop the produce.", "Juice greens first, then apple and cucumber.", "Stir in lime and serve over ice."],
      status: "published",
    },
    {
      title: "Sunday Tray Roast",
      slug: "sunday-tray-roast",
      excerpt: "Vegetables, lemon and olive oil, roasted until the edges colour.",
      body: "Toss vegetables with oil, salt and lemon. Roast until tender, then finish with herbs while the tray is still warm.",
      image: "/images/salad.jpg",
      appliance: "Naulomatic Hearth Oven",
      time: "40 minutes",
      servings: "4",
      ingredients: ["500 g mixed vegetables", "2 tbsp olive oil", "1 lemon", "Salt and herbs"],
      steps: ["Heat the oven to 200°C.", "Toss vegetables with oil, salt and lemon.", "Roast for 30 to 35 minutes.", "Finish with herbs."],
      status: "published",
    },
    {
      title: "Honey Toast with Ricotta",
      slug: "honey-toast-ricotta",
      excerpt: "Thick toast, soft cheese and a little honey.",
      body: "Toast thick slices to a deep gold, spread with ricotta and finish with honey and cracked pepper or berries.",
      image: "/images/toast.jpg",
      appliance: "Naulomatic Shade Toaster",
      time: "7 minutes",
      servings: "2",
      ingredients: ["2 thick slices of bread", "Ricotta", "Honey", "Berries"],
      steps: ["Choose a medium-deep shade.", "Toast the slices.", "Spread with ricotta and drizzle honey."],
      status: "published",
    },
    {
      title: "Evening Cuban Coffee",
      slug: "evening-cuban-coffee",
      excerpt: "A short, sweet coffee with a foamed sugar top.",
      body: "Whip sugar with the first drops of espresso, then pour the rest of the shot through the foam and serve in small cups.",
      image: "/images/espresso.jpg",
      appliance: "Naulomatic Compact Crema",
      time: "10 minutes",
      servings: "2",
      ingredients: ["2 shots espresso", "2 tsp sugar", "Small cups"],
      steps: ["Start the espresso.", "Whip sugar with the first drops.", "Pour the remaining coffee through the foam."],
      status: "published",
    },
    {
      title: "Blistered Bench Pizza",
      slug: "blistered-bench-pizza",
      excerpt: "A thin base, tomato and mozzarella, baked hot.",
      body: "Stretch the dough, spoon tomato over the base and bake until the edge blisters. Finish with olive oil.",
      image: "/images/pizza.jpg",
      appliance: "Naulomatic Pizza Stone Oven",
      time: "20 minutes",
      servings: "2",
      ingredients: ["1 pizza base", "Tomato sauce", "Mozzarella", "Olive oil"],
      steps: ["Preheat with the stone inside.", "Top the base lightly.", "Bake until the crust colours.", "Rest for a minute before slicing."],
      status: "published",
    },
  ]);

  await Journal.insertMany([
    {
      title: "How to dial in a new bag of coffee",
      slug: "dial-in-new-coffee",
      excerpt: "A small change in grind can turn a sharp cup into a sweet one.",
      body: "Start with the recipe you already trust. If the shot runs fast and tastes thin, grind a little finer. If it drips slowly and tastes bitter, grind a little coarser. Change one thing at a time and taste again.\n\nLet a freshly roasted bag rest for a few days. Notes written on the bench are more useful than memory.",
      image: "/images/beans.jpg",
      status: "published",
    },
    {
      title: "Choosing a finish for a shared kitchen",
      slug: "choosing-a-finish",
      excerpt: "Steel hides fingerprints. Dark finishes make the bench feel quieter.",
      body: "Brushed steel suits bright kitchens and wipes clean after milk. Ink black softens a pale bench. Sea salt feels lighter in smaller rooms. Choose the finish you will enjoy seeing every morning.",
      image: "/images/hero-kitchen2.jpg",
      status: "published",
    },
    {
      title: "A calmer way to host breakfast",
      slug: "host-breakfast",
      excerpt: "Set the oven, the kettle and the toaster before guests arrive.",
      body: "Bake the tray the night before if you can. In the morning, heat the oven, set the kettle to the temperature you need, and toast in batches. Coffee can wait until people sit down.",
      image: "/images/breakfast.jpg",
      status: "published",
    },
  ]);

  await Setting.insertMany([
    { key: "storeName", value: "Naulomatic" },
    { key: "supportEmail", value: "care@naulomatic.com.au" },
    { key: "supportPhone", value: "" },
    { key: "freeShippingThreshold", value: 49 },
    { key: "currency", value: "AUD" },
    { key: "locale", value: "en-AU" },
    { key: "footerNote", value: "Considered appliances for Australian kitchens." },
  ]);

  const sampleItems = [
    { product: productDocs[0]._id, name: productDocs[0].name, slug: productDocs[0].slug, image: productDocs[0].images[0], colour: "Brushed Steel", price: productDocs[0].price, quantity: 1, sku: productDocs[0].sku },
    { product: productDocs[17]._id, name: productDocs[17].name, slug: productDocs[17].slug, image: productDocs[17].images[0], colour: "Standard", price: productDocs[17].price, quantity: 2, sku: productDocs[17].sku },
  ];

  await Order.create([
    {
      orderNumber: "NAU-20261201-A1B2C3",
      user: customer._id,
      email: customer.email,
      items: sampleItems,
      shippingAddress: customer.addresses[0],
      billingAddress: customer.addresses[0],
      subtotal: 833,
      discount: 0,
      shipping: 0,
      gst: 75.73,
      total: 833,
      status: "processing",
      paymentStatus: "paid",
      cardLast4: "4242",
      timeline: [
        { status: "paid", note: "Payment received" },
        { status: "processing", note: "Packed at the Melbourne warehouse" },
      ],
    },
    {
      orderNumber: "NAU-20261118-D4E5F6",
      user: customer._id,
      email: customer.email,
      items: [sampleItems[1]],
      shippingAddress: customer.addresses[0],
      billingAddress: customer.addresses[0],
      subtotal: 84,
      discount: 0,
      shipping: 0,
      gst: 7.64,
      total: 84,
      status: "delivered",
      paymentStatus: "paid",
      trackingNumber: "AUS-884120",
      cardLast4: "4242",
      timeline: [
        { status: "paid", note: "Payment received" },
        { status: "shipped", note: "Handed to the carrier" },
        { status: "delivered", note: "Delivered to Brunswick" },
      ],
    },
    {
      orderNumber: "NAU-20261210-G7H8I9",
      email: "guest@naulomatic.example",
      items: [
        { product: productDocs[13]._id, name: productDocs[13].name, slug: productDocs[13].slug, image: productDocs[13].images[0], colour: "Sea Salt", price: 189, quantity: 1 },
      ],
      shippingAddress: { firstName: "Sam", lastName: "Ng", line1: "4 George Street", suburb: "Sydney", state: "NSW", postcode: "2000", country: "Australia" },
      subtotal: 189,
      discount: 18.9,
      couponCode: "NAULO10",
      shipping: 0,
      gst: 15.46,
      total: 170.1,
      status: "paid",
      paymentStatus: "paid",
      cardLast4: "4242",
      timeline: [{ status: "paid", note: "Payment received" }],
    },
  ]);

  await Message.create({
    name: "Riley",
    email: "riley@naulomatic.example",
    topic: "Delivery",
    message: "Could you confirm whether the Barista One ships with a milk jug?",
    status: "new",
  });

  await Newsletter.create({ email: "reader@naulomatic.example" });
  await Registration.create({
    user: customer._id,
    email: customer.email,
    productName: "Naulomatic Barista One",
    serial: "SB1-20441",
    purchasedAt: new Date("2026-11-18"),
  });

    await Audit.create({
      actor: admin.email,
      action: "seed",
      entity: "database",
      meta: { products: productDocs.length, categories: categoryDocs.length, media: mediaFiles.length },
    });

    console.log("Seeded Naulomatic commerce");
    console.log(`Media library: ${mediaFiles.length} files in /uploads`);
    console.log("Accounts:");
    console.log("  admin@naulomatic.example / NaulomaticAdmin!23");
    console.log("  editor@naulomatic.example / NaulomaticAdmin!23");
    console.log("  support@naulomatic.example / NaulomaticAdmin!23");
    console.log("  customer@naulomatic.example / NaulomaticHome!23");
    console.log("Seed complete.");
    return { seeded: true, mediaCount: mediaFiles.length };
  } finally {
    if (!reuseConnection) {
      await mongoose.disconnect();
    }
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const ifEmpty = process.argv.includes("--if-empty");
  seedDatabase({ ifEmpty }).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
