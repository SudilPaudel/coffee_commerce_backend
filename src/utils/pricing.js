export const FREE_SHIPPING_THRESHOLD = 49;
export const STANDARD_SHIPPING = 9.95;

export function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function lineTotal(price, quantity) {
  const qty = Number(quantity);
  const unit = Number(price);
  if (!Number.isFinite(unit) || !Number.isFinite(qty) || qty < 1) {
    throw new Error("Invalid line item");
  }
  return roundMoney(unit * qty);
}

export function cartSubtotal(items) {
  return roundMoney(
    (items || []).reduce((sum, item) => sum + lineTotal(item.price, item.quantity), 0)
  );
}

export function applyCoupon(subtotal, coupon) {
  if (!coupon) return { discount: 0, code: null };
  if (coupon.active === false) {
    throw new Error("This code is no longer active");
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    throw new Error("This code has expired");
  }
  if (coupon.minOrder && subtotal < coupon.minOrder) {
    throw new Error(`Spend at least $${coupon.minOrder.toFixed(2)} to use this code`);
  }
  let discount = 0;
  if (coupon.type === "percent") {
    discount = subtotal * (Number(coupon.value) / 100);
  } else {
    discount = Number(coupon.value);
  }
  discount = Math.min(roundMoney(discount), subtotal);
  return { discount, code: coupon.code };
}

export function shippingFor(subtotal, method = "standard") {
  if (method === "express") return 14.95;
  if (subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
  return STANDARD_SHIPPING;
}

export function gstIncluded(total) {
  return roundMoney(Number(total) / 11);
}

export function quoteCart(items, coupon, method = "standard") {
  const subtotal = cartSubtotal(items);
  const { discount, code } = applyCoupon(subtotal, coupon);
  const afterDiscount = roundMoney(subtotal - discount);
  const shipping = items?.length ? shippingFor(afterDiscount, method) : 0;
  const total = roundMoney(afterDiscount + shipping);
  return {
    subtotal,
    discount,
    couponCode: code,
    shipping,
    total,
    gst: gstIncluded(total),
    currency: "AUD",
  };
}

export function luhnValid(number) {
  const digits = String(number || "").replace(/\s+/g, "");
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let doubleDigit = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i]);
    if (doubleDigit) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    doubleDigit = !doubleDigit;
  }
  return sum % 10 === 0;
}

export function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const ORDER_STATUSES = [
  "pending",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

export function canTransition(from, to) {
  const allowed = {
    pending: ["paid", "cancelled"],
    paid: ["processing", "cancelled", "refunded"],
    processing: ["shipped", "cancelled", "refunded"],
    shipped: ["delivered", "refunded"],
    delivered: ["refunded"],
    cancelled: [],
    refunded: [],
  };
  return Boolean(allowed[from]?.includes(to));
}
