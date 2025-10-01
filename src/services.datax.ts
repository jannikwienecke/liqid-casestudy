import { logger } from "./logger";
import type { DataxProductRaw, DataxAllocationRaw } from "./types";

const DATAX_BASE_URL = process.env.DATAX_BASE_URL || "http://localhost:3000";

async function fetchJson<T>(path: string): Promise<T> {
  const url = `${DATAX_BASE_URL}${path}`;
  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchDataxProducts(): Promise<DataxProductRaw[]> {
  const data = await fetchJson<DataxProductRaw[]>("/products");
  logger.debug({ count: data.length }, "fetched products");
  return data;
}

export async function fetchDataxAllocations(): Promise<DataxAllocationRaw[]> {
  const data = await fetchJson<DataxAllocationRaw[]>("/allocations");
  logger.debug({ count: data.length }, "fetched allocations");
  return data;
}
