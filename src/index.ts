import { Context, Hono } from "hono";
import { serve } from "@hono/node-server";
import { logger } from "./logger";
import { runSync } from "./services.sync";
import { prismaClient } from "./database";

const app = new Hono()
  .get("/health", (c: Context) =>
    c.json({
      status: "running",
    })
  )

  /**
   * Sync the data from the source to the database
   */
  .post("/sync", async (c: Context) => {
    logger.info("starting sync");
    try {
      const stats = await runSync();
      return c.json({ status: "ok", ...stats });
    } catch (err: unknown) {
      logger.error({ err }, "sync failed");
      return c.json({ status: "error", message: (err as Error)?.message }, 500);
    }
  })

  /**
   * Get all products from the database
   */
  .get("/products", async (c: Context) => {
    logger.info("fetching products");
    const products = await prismaClient.product.findMany({
      include: { allocations: true },
      orderBy: { id: "asc" },
    });

    return c.json(products);
  });

serve(
  {
    fetch: app.fetch,
    port: 4000,
  },
  (address) => {
    logger.info({ port: address.port }, "api running");
  }
);

export default app;
