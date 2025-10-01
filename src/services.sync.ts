import { ProductType } from "@prisma/client";
import { prismaClient } from "./database";
import { logger } from "./logger";
import { fetchDataxAllocations, fetchDataxProducts } from "./services.datax";
import {
  DataxAllocationRaw,
  DataxProductRaw,
  NormalizedAllocationItem,
  ProductData,
  SyncResultStats,
} from "./types";

export async function runSync(): Promise<SyncResultStats> {
  logger.info("starting data sync");

  const [productsRaw, allocationsRaw] = await Promise.all([
    fetchDataxProducts(),
    fetchDataxAllocations(),
  ]);

  logger.debug(
    { products: productsRaw.length, allocations: allocationsRaw.length },
    "fetched source datasets"
  );

  const allocationMap = new Map(allocationsRaw.map((a) => [a.id, a]));

  const stats: SyncResultStats = {
    processed: 0,
    stored: 0,
    skipped: 0,
    errors: [],
  };

  for (const p of productsRaw) {
    stats.processed += 1;
    try {
      if (!validateProduct(p)) {
        stats.skipped += 1;
        const reason = "missing or invalid productType";
        stats.errors.push({ id: p.id, reason });
        logger.warn({ id: p.id }, reason);
        continue;
      }

      const allocationRaw = allocationMap.get(p.id);
      if (!allocationRaw) {
        stats.skipped += 1;
        const reason = "missing allocation";
        stats.errors.push({ id: p.id, reason });
        logger.warn({ id: p.id }, reason);
        continue;
      }
      const normalizedAllocations = normalizeAllocation(allocationRaw);

      const joined: ProductData = {
        id: p.id,
        profit: p.profit,
        currentAmount: p.currentAmount,
        investedAmount: p.investedAmount,
        productType: p.productType,
        allocations: normalizedAllocations,
      };

      await persistJoined(joined);

      stats.stored += 1;

      logger.debug(
        { id: p.id, allocations: normalizedAllocations.length },
        "stored product"
      );
    } catch (err) {
      stats.skipped += 1;
      const reason = (err as Error)?.message || "unexpected error";
      stats.errors.push({ id: p.id, reason });
      logger.error({ err, id: p.id }, "failed to process product");
    }
  }

  logger.info(stats, "sync completed");
  return stats;
}

async function persistJoined(p: ProductData) {
  const { allocations, productType, ...product } = p;

  await prismaClient.$transaction(async (tx) => {
    await tx.product.upsert({
      where: { id: product.id },
      update: {
        ...product,
        type: productType as ProductType,
      },
      create: {
        ...product,
        type: productType as ProductType,
      },
    });

    await tx.allocation.deleteMany({ where: { productId: product.id } });

    if (allocations.length) {
      await tx.allocation.createMany({
        data: allocations.map((a, idx) => ({
          id: `${product.id}_alloc_${idx}`,
          productId: product.id,
          ...a,
        })),
      });
    }
  });
}

function validateProduct(
  raw: DataxProductRaw
): raw is Required<DataxProductRaw> {
  return (
    !!raw.productType &&
    typeof raw.productType === "string" &&
    raw.productType in ProductType
  );
}

function normalizeAllocation(raw: DataxAllocationRaw) {
  return raw.allocation.assetClass.reduce((prevItems, ac) => {
    return prevItems.concat(
      ac.region.map((reg) => ({
        assetClass: ac.name,
        region: reg.name,
        securityIsin: reg.security.isin,
        securityCount: reg.security.count,
      }))
    );
  }, [] as NormalizedAllocationItem[]);
}
