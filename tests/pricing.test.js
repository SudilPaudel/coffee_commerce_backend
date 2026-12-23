import test from "node:test";
import assert from "node:assert/strict";
import {
  cartSubtotal,
  quoteCart,
  applyCoupon,
  shippingFor,
  luhnValid,
  canTransition,
  slugify,
  gstIncluded,
} from "../src/utils/pricing.js";

test("line totals and subtotal round to cents", () => {
  assert.equal(cartSubtotal([{ price: 19.95, quantity: 2 }]), 39.9);
});

test("standard shipping is free at the threshold", () => {
  assert.equal(shippingFor(48.99), 9.95);
  assert.equal(shippingFor(49), 0);
  assert.equal(shippingFor(20, "express"), 14.95);
});

test("percent and fixed coupons reduce the subtotal", () => {
  assert.equal(applyCoupon(200, { code: "NAULO10", type: "percent", value: 10, active: true }).discount, 20);
  assert.equal(applyCoupon(200, { code: "WELCOME25", type: "fixed", value: 25, minOrder: 150, active: true }).discount, 25);
});

test("coupon minimum is enforced", () => {
  assert.throws(() => applyCoupon(40, { code: "WELCOME25", type: "fixed", value: 25, minOrder: 150, active: true }));
});

test("quote includes discount, shipping and GST", () => {
  const quote = quoteCart(
    [{ price: 100, quantity: 1 }],
    { code: "NAULO10", type: "percent", value: 10, active: true }
  );
  assert.equal(quote.subtotal, 100);
  assert.equal(quote.discount, 10);
  assert.equal(quote.shipping, 0);
  assert.equal(quote.total, 90);
  assert.equal(quote.gst, gstIncluded(90));
});

test("demo card numbers must pass Luhn", () => {
  assert.equal(luhnValid("4242424242424242"), true);
  assert.equal(luhnValid("4242424242424241"), false);
  assert.equal(luhnValid("123"), false);
});

test("order status transitions stay on the fulfilment path", () => {
  assert.equal(canTransition("paid", "processing"), true);
  assert.equal(canTransition("delivered", "processing"), false);
  assert.equal(canTransition("cancelled", "paid"), false);
});

test("slugify makes stable product paths", () => {
  assert.equal(slugify("Naulomatic Barista One"), "naulomatic-barista-one");
});
