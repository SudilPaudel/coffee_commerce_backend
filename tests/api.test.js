import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";

const uri = "mongodb://127.0.0.1:27017/naulomatic_commerce";

async function withServer(fn) {
  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("health endpoint responds", async () => {
  await mongoose.connect(uri);
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
  });
});

test("catalog returns published products", async () => {
  await mongoose.connect(uri);
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/products?limit=5`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(body.products));
    assert.ok(body.products.length > 0);
  });
});

test("customer can sign in and read the account", async () => {
  await mongoose.connect(uri);
  await withServer(async (base) => {
    const login = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "customer@naulomatic.example", password: "NaulomaticHome!23" }),
    });
    const session = await login.json();
    assert.equal(login.status, 200);
    assert.ok(session.token);
    const me = await fetch(`${base}/api/auth/me`, { headers: { Authorization: `Bearer ${session.token}` } });
    const body = await me.json();
    assert.equal(body.user.email, "customer@naulomatic.example");
  });
});

test("admin stats require a staff session", async () => {
  await mongoose.connect(uri);
  await withServer(async (base) => {
    const denied = await fetch(`${base}/api/admin/stats`);
    assert.equal(denied.status, 401);
    const login = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@naulomatic.example", password: "NaulomaticAdmin!23" }),
    });
    const session = await login.json();
    const stats = await fetch(`${base}/api/admin/stats`, { headers: { Authorization: `Bearer ${session.token}` } });
    const body = await stats.json();
    assert.equal(stats.status, 200);
    assert.ok(body.products > 0);
  });
});

test("guest can add an item to the bag", async () => {
  await mongoose.connect(uri);
  await withServer(async (base) => {
    const catalog = await fetch(`${base}/api/products?limit=1`);
    const { products } = await catalog.json();
    const added = await fetch(`${base}/api/cart/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: products[0]._id, quantity: 1 }),
    });
    const body = await added.json();
    assert.equal(added.status, 201);
    assert.equal(body.cart.items.length, 1);
  });
});

test.after(async () => {
  await mongoose.disconnect();
});
