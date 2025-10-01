import { beforeEach, describe, expect, test } from "vitest";
import { prismaClient } from "./database";
import { runSync } from "./services.sync";
import { testClient } from "hono/testing";
import app from "./index"; // Your Hono app

const hono = testClient(app);

describe("sync & products", () => {
  beforeEach(async () => {
    await prismaClient.allocation.deleteMany();
    await prismaClient.product.deleteMany();
  });

  test("runSync stores products & allocations", async () => {
    const response = await hono.sync.$post();

    expect(response.status).toBe(200);

    const data = await response.json();

    expect(data).toHaveProperty("processed");
    expect(data).toHaveProperty("stored");
    expect(data).toHaveProperty("skipped");
    expect(data).toHaveProperty("errors");
    expect(data).toHaveProperty("status");

    if (data.status === "ok" && "processed" in data) {
      expect(data.processed).toBe(500);
      expect(data.stored).toBe(480);
      expect(data.skipped).toBe(20);
      expect(data.errors.length).toBe(20);
    }
  });

  test("/products endpoint returns nested allocation structure", async () => {
    await runSync();

    const response = await hono.products.$get();
    expect(response.status).toBe(200);
    const products = await response.json();
    expect(products.length).toBe(480); // As
  });
});
